import { createHmac, timingSafeEqual } from "node:crypto";
import type { Currency, Trip } from "@/types";

export type PaymentProviderName = "mock" | "lemonsqueezy";

export interface CheckoutUser {
  id: string;
  email: string;
}

export interface CreateCheckoutInput {
  trip: Trip;
  user: CheckoutUser;
  /** Gde provajder vraća kupca posle uspešne uplate. */
  successUrl: string;
  /** Trenutak za obračun akcijske cene (podrazumevano: sada). */
  now?: Date;
  /** Kupovina bez prijave (samo email): nalog je napravljen tiho, pristup stiže mejlom. */
  guest?: boolean;
  /** Konačna cena (akcija + naš kod), izračunata na serveru. Bez nje: `getEffectivePrice(trip)`. */
  amountCents?: number;
  /** Naš kod za popust (već uračunat u `amountCents`), za evidenciju. */
  discountCode?: string | null;
  /** Kod koji proverava sam provajder (Lemon Squeezy `discount_code`). */
  providerDiscountCode?: string | null;
}

export interface CheckoutSession {
  checkoutUrl: string;
  sessionId: string;
}

/** Normalizovan događaj iz webhook-a, nezavisan od provajdera. */
export type PaymentEvent =
  | {
      type: "order_paid" | "order_refunded";
      provider: PaymentProviderName;
      orderId: string;
      userId: string;
      tripId: string;
      amountCents: number;
      currency: Currency;
      /** Email kupca, ako ga provajder šalje (za mejl potvrde). */
      email?: string;
      /** Naš kod za popust iskorišćen u ovoj porudžbini. */
      discountCode?: string;
    }
  | { type: "ignored"; provider: PaymentProviderName; reason: string };

export interface PaymentProvider {
  readonly name: PaymentProviderName;
  /** Cena se računa na serveru iz `trip` (getEffectivePrice), nikad od klijenta. */
  createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession>;
  /** Proverava potpis i vraća normalizovan događaj. Baca `WebhookSignatureError` ako potpis nije ispravan. */
  verifyWebhook(rawBody: string, headers: Headers): Promise<PaymentEvent>;
  /** Vraća novac za porudžbinu kod provajdera (admin povraćaj). Mock: ništa. Baca grešku ako provajder odbije. */
  refundOrder?(providerOrderId: string): Promise<void>;
}

export class WebhookSignatureError extends Error {
  constructor(message = "Invalid webhook signature") {
    super(message);
    this.name = "WebhookSignatureError";
  }
}

export class PaymentConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentConfigError";
  }
}

/** HMAC-SHA256 u hex formatu (format koji koristi Lemon Squeezy `X-Signature`). */
export function hmacHex(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload, "utf8").digest("hex");
}

/** Poređenje potpisa u konstantnom vremenu. */
export function verifyHmacSignature(secret: string, payload: string, signature: string | null): boolean {
  if (!signature) return false;
  const expected = Buffer.from(hmacHex(secret, payload), "hex");
  const given = Buffer.from(signature.trim(), "hex");
  if (given.length !== expected.length) return false;
  return timingSafeEqual(expected, given);
}
