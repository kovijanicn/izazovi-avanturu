import { beforeEach, describe, expect, it, vi } from "vitest";

// Kolačići jednog browsera: demo skladište čita/piše preko next/headers cookies().
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
}));

const { getPurchasesForUser, hasAccess, recordPaid, recordRefunded } = await import("./purchases");
const { DEMO_PURCHASES_COOKIE } = await import("@/lib/demo");
type OrderInput = import("./purchases").OrderInput;

const order: OrderInput = {
  provider: "mock",
  providerOrderId: "order-1",
  userId: "user-1",
  tripId: "trip-1",
  amountCents: 2900,
  currency: "EUR",
};

describe("purchases store (demo cookie)", () => {
  beforeEach(() => jar.clear());

  it("records a paid purchase in a signed cookie and grants access", async () => {
    const { purchase, changed } = await recordPaid(order);
    expect(changed).toBe(true);
    expect(purchase.status).toBe("paid");
    expect(jar.get(DEMO_PURCHASES_COOKIE)).toMatch(/^[A-Za-z0-9_-]+\.[0-9a-f]{64}$/);
    expect(await hasAccess("user-1", "trip-1")).toBe(true);
    expect(await hasAccess("user-1", "trip-2")).toBe(false);
  });

  it("does not leak purchases to another user on the same browser", async () => {
    await recordPaid(order);
    expect(await hasAccess("user-2", "trip-1")).toBe(false);
    expect(await getPurchasesForUser("user-2")).toEqual([]);
  });

  it("is idempotent for repeated completions with the same order id", async () => {
    const first = await recordPaid(order);
    const second = await recordPaid(order);
    const third = await recordPaid({ ...order, amountCents: 1 });
    expect(second.changed).toBe(false);
    expect(third.changed).toBe(false);
    expect(second.purchase.id).toBe(first.purchase.id);
    expect(await getPurchasesForUser("user-1")).toHaveLength(1);
  });

  it("handles concurrent duplicate deliveries without duplicates", async () => {
    await Promise.all([recordPaid(order), recordPaid(order), recordPaid(order)]);
    expect(await getPurchasesForUser("user-1")).toHaveLength(1);
  });

  it("keeps separate purchases for separate orders", async () => {
    await recordPaid(order);
    await recordPaid({ ...order, providerOrderId: "order-2", tripId: "trip-2" });
    const list = await getPurchasesForUser("user-1");
    expect(list.map((p) => p.tripId).sort()).toEqual(["trip-1", "trip-2"]);
  });

  it("refund revokes access and a late paid replay does not restore it", async () => {
    await recordPaid(order);
    const refund = await recordRefunded(order);
    expect(refund.purchase.status).toBe("refunded");
    expect(await hasAccess("user-1", "trip-1")).toBe(false);

    const replay = await recordPaid(order);
    expect(replay.changed).toBe(false);
    expect(await hasAccess("user-1", "trip-1")).toBe(false);
    expect((await recordRefunded(order)).changed).toBe(false);
  });

  it("ignores a forged purchases cookie", async () => {
    await recordPaid(order);
    const [payload, sig] = jar.get(DEMO_PURCHASES_COOKIE)!.split(".");
    const forged = Buffer.from(
      JSON.stringify({ u: "user-1", p: [{ id: "x", tripId: "trip-9", status: "paid", createdAt: "2026-01-01" }] }),
    ).toString("base64url");
    jar.set(DEMO_PURCHASES_COOKIE, `${forged}.${sig}`);
    expect(await hasAccess("user-1", "trip-9")).toBe(false);
    expect(await getPurchasesForUser("user-1")).toEqual([]);
    expect(payload).toBeTruthy();
  });

  it("exposes only public fields to the user", async () => {
    await recordPaid(order);
    const [p] = await getPurchasesForUser("user-1");
    expect(Object.keys(p).sort()).toEqual(["createdAt", "id", "status", "tripId"]);
  });
});
