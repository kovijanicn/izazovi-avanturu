import { randomUUID } from "node:crypto";
import { z } from "zod";
import { env } from "@/lib/env";
import { getEffectivePrice } from "@/lib/pricing";
import {
  hmacHex,
  verifyHmacSignature,
  WebhookSignatureError,
  type CheckoutSession,
  type CreateCheckoutInput,
  type PaymentEvent,
  type PaymentProvider,
} from "./provider";

/**
 * Mock provajder za lokalni razvoj. Sesija je potpisan token (bez stanja na serveru), pa
 * `/api/mock-checkout/complete` radi i posle restarta dev servera.
 */
const DEV_SECRET = "mock-dev-secret";
const secret = () => env.LEMONSQUEEZY_WEBHOOK_SECRET ?? DEV_SECRET;

const sessionSchema = z.object({
  o: z.string(), // order id
  u: z.string(), // user id
  t: z.string(), // trip id
  a: z.number().int().nonnegative(), // amount cents
  c: z.literal("EUR"),
});
export type MockSession = z.infer<typeof sessionSchema>;

export function encodeMockSession(s: MockSession): string {
  const payload = Buffer.from(JSON.stringify(s), "utf8").toString("base64url");
  return `${payload}.${hmacHex(secret(), payload)}`;
}

/** Vraća podatke sesije ili `null` ako je token neispravan ili izmenjen. */
export function decodeMockSession(token: string): MockSession | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig || !verifyHmacSignature(secret(), payload, sig)) return null;
  try {
    const parsed = sessionSchema.safeParse(JSON.parse(Buffer.from(payload, "base64url").toString("utf8")));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const webhookSchema = z.object({
  event: z.enum(["order_paid", "order_refunded"]),
  orderId: z.string().min(1),
  userId: z.string().min(1),
  tripId: z.string().min(1),
  amountCents: z.number().int().nonnegative(),
});

/** Potpisuje telo mock webhook-a (za testove i ručno testiranje). */
export function signMockWebhook(rawBody: string): string {
  return hmacHex(secret(), rawBody);
}

export const mockProvider: PaymentProvider = {
  name: "mock",

  async createCheckout({ trip, user, now }: CreateCheckoutInput): Promise<CheckoutSession> {
    const price = getEffectivePrice(trip, now);
    const sessionId = encodeMockSession({
      o: `mock_${randomUUID()}`,
      u: user.id,
      t: trip.id,
      a: price.cents,
      c: price.currency,
    });
    // Relativan URL; ruta /api/checkout ga pretvara u apsolutni.
    return { checkoutUrl: `/api/mock-checkout/complete?session=${encodeURIComponent(sessionId)}`, sessionId };
  },

  async verifyWebhook(rawBody: string, headers: Headers): Promise<PaymentEvent> {
    if (!verifyHmacSignature(secret(), rawBody, headers.get("x-signature"))) {
      throw new WebhookSignatureError();
    }
    const parsed = webhookSchema.safeParse(JSON.parse(rawBody));
    if (!parsed.success) return { type: "ignored", provider: "mock", reason: "invalid payload" };
    const { event, ...rest } = parsed.data;
    return { type: event, provider: "mock", currency: "EUR", ...rest };
  },
};
