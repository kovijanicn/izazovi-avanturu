import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { jar, req } from "@/test/cookie-jar";

vi.mock("next/headers", async () => (await import("@/test/cookie-jar")).cookiesMock());

const { POST } = await import("./route");
const { signMockWebhook } = await import("@/lib/payments/mock");
const { fulfillPaidOrder, fulfillRefund } = await import("@/lib/fulfillment");
const { clearOutbox, getOutbox } = await import("@/lib/email/mock");
const { hasAccess } = await import("@/lib/db/purchases");

const body = JSON.stringify({ event: "order_paid", orderId: "o1", userId: "u1", tripId: "t1", amountCents: 100 });

describe("POST /api/webhooks/payment", () => {
  beforeEach(() => {
    jar.clear();
    clearOutbox();
  });

  it("401 on bad signature, 400 on bad JSON, 413 on huge body", async () => {
    const bad = await POST(new NextRequest("http://x/api/webhooks/payment", { method: "POST", body, headers: { "x-signature": "00" } }));
    expect(bad.status).toBe(401);
    const junk = "{not json";
    const r = await POST(new NextRequest("http://x/api/webhooks/payment", { method: "POST", body: junk, headers: { "x-signature": signMockWebhook(junk) } }));
    expect(r.status).toBe(400);
    const huge = "x".repeat(600 * 1024);
    expect((await POST(req("/api/webhooks/payment", { method: "POST", body: huge }))).status).toBe(413);
  });

  it("in demo mode a valid event is acknowledged but ignored (purchases live in the buyer's cookie)", async () => {
    const res = await POST(new NextRequest("http://x/api/webhooks/payment", { method: "POST", body, headers: { "x-signature": signMockWebhook(body) } }));
    expect(await res.json()).toEqual({ ok: true, ignored: "demo mode" });
  });
});

describe("fulfillment", () => {
  beforeEach(() => {
    jar.clear();
    clearOutbox();
  });

  const order = {
    provider: "mock" as const,
    providerOrderId: "f-1",
    userId: "u-f",
    tripId: "7b1e9f3a-1c2d-4e5f-8a9b-000000000002",
    amountCents: 2900,
    currency: "EUR" as const,
  };

  it("paid → one confirmation email; refund → one refund email and access revoked", async () => {
    await fulfillPaidOrder(order, { email: "f@x.rs", origin: "http://localhost:3000" });
    await fulfillPaidOrder(order, { email: "f@x.rs" });
    expect(getOutbox().map((e) => e.kind)).toEqual(["purchase_confirmation"]);
    expect(await hasAccess("u-f", order.tripId)).toBe(true);

    await fulfillRefund(order, { email: "f@x.rs" });
    await fulfillRefund(order, { email: "f@x.rs" });
    expect(getOutbox().map((e) => e.kind)).toEqual(["refund", "purchase_confirmation"]);
    expect(getOutbox()[0].html).toContain("Stara planina");
    expect(await hasAccess("u-f", order.tripId)).toBe(false);
  });

  it("skips the email without a known address but still grants access", async () => {
    await fulfillPaidOrder({ ...order, providerOrderId: "f-2", userId: "u-g" });
    expect(getOutbox()).toHaveLength(0);
    expect(await hasAccess("u-g", order.tripId)).toBe(true);
  });
});
