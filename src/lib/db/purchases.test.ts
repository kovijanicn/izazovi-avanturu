import { beforeEach, describe, expect, it } from "vitest";
import { __resetMemoryStore, getPurchasesForUser, hasAccess, recordPaid, recordRefunded, type OrderInput } from "./purchases";

const order: OrderInput = {
  provider: "mock",
  providerOrderId: "order-1",
  userId: "user-1",
  tripId: "trip-1",
  amountCents: 2900,
  currency: "EUR",
};

describe("purchases store (in-memory)", () => {
  beforeEach(() => __resetMemoryStore());

  it("records a paid purchase and grants access", async () => {
    const { purchase, changed } = await recordPaid(order);
    expect(changed).toBe(true);
    expect(purchase.status).toBe("paid");
    expect(await hasAccess("user-1", "trip-1")).toBe(true);
    expect(await hasAccess("user-2", "trip-1")).toBe(false);
  });

  it("is idempotent for repeated webhooks with the same order id", async () => {
    const first = await recordPaid(order);
    const second = await recordPaid(order);
    const third = await recordPaid({ ...order, amountCents: 1 });
    expect(second.changed).toBe(false);
    expect(third.changed).toBe(false);
    expect(second.purchase.id).toBe(first.purchase.id);
    expect(third.purchase.amountCents).toBe(2900);
    expect(await getPurchasesForUser("user-1")).toHaveLength(1);
  });

  it("handles concurrent duplicate deliveries without duplicates", async () => {
    await Promise.all([recordPaid(order), recordPaid(order), recordPaid(order)]);
    expect(await getPurchasesForUser("user-1")).toHaveLength(1);
  });

  it("refund revokes access and a late paid webhook does not restore it", async () => {
    await recordPaid(order);
    const refund = await recordRefunded(order);
    expect(refund?.purchase.status).toBe("refunded");
    expect(await hasAccess("user-1", "trip-1")).toBe(false);

    const replay = await recordPaid(order);
    expect(replay.changed).toBe(false);
    expect(replay.purchase.status).toBe("refunded");
    expect(await hasAccess("user-1", "trip-1")).toBe(false);
    expect((await recordRefunded(order))?.changed).toBe(false);
  });

  it("exposes only public fields to the user", async () => {
    await recordPaid(order);
    const [p] = await getPurchasesForUser("user-1");
    expect(Object.keys(p).sort()).toEqual(["createdAt", "id", "status", "tripId"]);
  });
});
