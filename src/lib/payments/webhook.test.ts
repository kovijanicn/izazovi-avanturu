import { describe, expect, it } from "vitest";
import { hmacHex, verifyHmacSignature, WebhookSignatureError } from "./provider";
import { lemonSqueezyProvider } from "./lemonsqueezy";
import { mockProvider, signMockWebhook, decodeMockSession, encodeMockSession } from "./mock";

const SECRET = "test-webhook-secret"; // iz vitest.config.ts

const lsBody = (eventName: string, status = "paid") =>
  JSON.stringify({
    meta: { event_name: eventName, custom_data: { user_id: "user-1", trip_id: "trip-1" } },
    data: { id: "12345", type: "orders", attributes: { status, total: 2900, currency: "EUR" } },
  });

const headers = (sig: string) => new Headers({ "X-Signature": sig, "Content-Type": "application/json" });

describe("verifyHmacSignature", () => {
  it("accepts a valid signature", () => {
    expect(verifyHmacSignature(SECRET, "payload", hmacHex(SECRET, "payload"))).toBe(true);
  });

  it("rejects wrong, missing, truncated and non-hex signatures", () => {
    const good = hmacHex(SECRET, "payload");
    expect(verifyHmacSignature(SECRET, "payload", hmacHex("other", "payload"))).toBe(false);
    expect(verifyHmacSignature(SECRET, "payload!", good)).toBe(false);
    expect(verifyHmacSignature(SECRET, "payload", null)).toBe(false);
    expect(verifyHmacSignature(SECRET, "payload", good.slice(0, 20))).toBe(false);
    expect(verifyHmacSignature(SECRET, "payload", "zz".repeat(32))).toBe(false);
  });
});

describe("lemonSqueezyProvider.verifyWebhook", () => {
  it("returns order_paid for a correctly signed order_created", async () => {
    const body = lsBody("order_created");
    const event = await lemonSqueezyProvider.verifyWebhook(body, headers(hmacHex(SECRET, body)));
    expect(event).toEqual({
      type: "order_paid",
      provider: "lemonsqueezy",
      orderId: "12345",
      userId: "user-1",
      tripId: "trip-1",
      amountCents: 2900,
      currency: "EUR",
    });
  });

  it("returns order_refunded for order_refunded", async () => {
    const body = lsBody("order_refunded", "refunded");
    const event = await lemonSqueezyProvider.verifyWebhook(body, headers(hmacHex(SECRET, body)));
    expect(event.type).toBe("order_refunded");
  });

  it("ignores unpaid orders and other events", async () => {
    for (const body of [lsBody("order_created", "pending"), lsBody("subscription_created")]) {
      const event = await lemonSqueezyProvider.verifyWebhook(body, headers(hmacHex(SECRET, body)));
      expect(event.type).toBe("ignored");
    }
  });

  it("throws WebhookSignatureError for an invalid signature", async () => {
    const body = lsBody("order_created");
    await expect(lemonSqueezyProvider.verifyWebhook(body, headers(hmacHex("wrong", body)))).rejects.toBeInstanceOf(
      WebhookSignatureError,
    );
  });

  it("throws when the body was tampered with after signing", async () => {
    const body = lsBody("order_created");
    const sig = hmacHex(SECRET, body);
    const tampered = body.replace("2900", "1");
    await expect(lemonSqueezyProvider.verifyWebhook(tampered, headers(sig))).rejects.toBeInstanceOf(
      WebhookSignatureError,
    );
  });
});

describe("mockProvider", () => {
  it("verifies signed mock webhooks and rejects unsigned ones", async () => {
    const body = JSON.stringify({ event: "order_paid", orderId: "o1", userId: "u1", tripId: "t1", amountCents: 100 });
    await expect(mockProvider.verifyWebhook(body, headers(signMockWebhook(body)))).resolves.toMatchObject({
      type: "order_paid",
      orderId: "o1",
    });
    await expect(mockProvider.verifyWebhook(body, new Headers())).rejects.toBeInstanceOf(WebhookSignatureError);
  });

  it("round-trips checkout sessions and rejects tampered tokens", () => {
    const token = encodeMockSession({ o: "mock_1", u: "u1", t: "t1", a: 2900, c: "EUR" });
    expect(decodeMockSession(token)).toEqual({ o: "mock_1", u: "u1", t: "t1", a: 2900, c: "EUR" });
    const [payload, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ o: "mock_1", u: "u1", t: "t1", a: 1, c: "EUR" })).toString("base64url");
    expect(decodeMockSession(`${forged}.${sig}`)).toBeNull();
    expect(decodeMockSession(`${payload}.`)).toBeNull();
    expect(decodeMockSession("garbage")).toBeNull();
  });
});

describe("lemonSqueezy event extras", () => {
  it("passes through buyer email and our discount code", async () => {
    const body = JSON.stringify({
      meta: { event_name: "order_created", custom_data: { user_id: "u", trip_id: "t", discount_code: "PRVIH100" } },
      data: { id: 9, type: "orders", attributes: { status: "paid", total: 2320, currency: "EUR", user_email: "Kupac@X.rs" } },
    });
    const event = await lemonSqueezyProvider.verifyWebhook(body, headers(hmacHex(SECRET, body)));
    expect(event).toMatchObject({ type: "order_paid", email: "kupac@x.rs", discountCode: "PRVIH100", amountCents: 2320 });
  });
});
