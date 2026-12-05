import { z } from "zod";
import { env } from "@/lib/env";
import { getEffectivePrice } from "@/lib/pricing";
import {
  PaymentConfigError,
  verifyHmacSignature,
  WebhookSignatureError,
  type CheckoutSession,
  type CreateCheckoutInput,
  type PaymentEvent,
  type PaymentProvider,
} from "./provider";

const API_URL = "https://api.lemonsqueezy.com/v1/checkouts";

const checkoutResponseSchema = z.object({
  data: z.object({ id: z.string(), attributes: z.object({ url: z.url() }) }),
});

const webhookSchema = z.object({
  meta: z.object({
    event_name: z.string(),
    custom_data: z
      .object({ user_id: z.string().optional(), trip_id: z.string().optional(), discount_code: z.string().optional() })
      .nullish(),
  }),
  data: z.object({
    id: z.union([z.string(), z.number()]).transform(String),
    type: z.string(),
    attributes: z.object({
      status: z.string().optional(),
      total: z.number().int().nonnegative().optional(),
      currency: z.string().optional(),
      user_email: z.string().optional(),
    }),
  }),
});

function requireConfig() {
  const { LEMONSQUEEZY_API_KEY, LEMONSQUEEZY_STORE_ID, LEMONSQUEEZY_VARIANT_ID } = env;
  if (!LEMONSQUEEZY_API_KEY || !LEMONSQUEEZY_STORE_ID || !LEMONSQUEEZY_VARIANT_ID) {
    throw new PaymentConfigError(
      "Lemon Squeezy nije podešen (LEMONSQUEEZY_API_KEY, LEMONSQUEEZY_STORE_ID, LEMONSQUEEZY_VARIANT_ID).",
    );
  }
  return { apiKey: LEMONSQUEEZY_API_KEY, storeId: LEMONSQUEEZY_STORE_ID, variantId: LEMONSQUEEZY_VARIANT_ID };
}

/** Parsira već verifikovano telo webhook-a u normalizovan događaj. */
export function parseLemonSqueezyEvent(rawBody: string): PaymentEvent {
  const parsed = webhookSchema.safeParse(JSON.parse(rawBody));
  if (!parsed.success) return { type: "ignored", provider: "lemonsqueezy", reason: "invalid payload" };
  const { meta, data } = parsed.data;
  const userId = meta.custom_data?.user_id;
  const tripId = meta.custom_data?.trip_id;

  let type: "order_paid" | "order_refunded";
  if (meta.event_name === "order_created" && data.attributes.status === "paid") type = "order_paid";
  else if (meta.event_name === "order_refunded") type = "order_refunded";
  else return { type: "ignored", provider: "lemonsqueezy", reason: `event ${meta.event_name}` };

  if (!userId || !tripId) return { type: "ignored", provider: "lemonsqueezy", reason: "missing custom_data" };
  if (data.attributes.currency && data.attributes.currency !== "EUR") {
    return { type: "ignored", provider: "lemonsqueezy", reason: `currency ${data.attributes.currency}` };
  }
  return {
    type,
    provider: "lemonsqueezy",
    orderId: data.id,
    userId,
    tripId,
    amountCents: data.attributes.total ?? 0,
    currency: "EUR",
    ...(meta.custom_data?.discount_code ? { discountCode: meta.custom_data.discount_code } : {}),
    ...(data.attributes.user_email ? { email: data.attributes.user_email.trim().toLowerCase() } : {}),
  };
}

export const lemonSqueezyProvider: PaymentProvider = {
  name: "lemonsqueezy",

  async createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession> {
    const { trip, user, successUrl, now, amountCents, discountCode, providerDiscountCode } = input;
    const { apiKey, storeId, variantId } = requireConfig();
    const price = getEffectivePrice(trip, now);

    const body = {
      data: {
        type: "checkouts",
        attributes: {
          custom_price: amountCents ?? price.cents,
          product_options: {
            name: `Blueprint: ${trip.title}`,
            description: trip.summary,
            redirect_url: successUrl,
            enabled_variants: [Number(variantId)],
          },
          checkout_options: { embed: false, media: false },
          checkout_data: {
            email: user.email,
            ...(providerDiscountCode ? { discount_code: providerDiscountCode } : {}),
            custom: { user_id: user.id, trip_id: trip.id, ...(discountCode ? { discount_code: discountCode } : {}) },
          },
          expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        },
        relationships: {
          store: { data: { type: "stores", id: storeId } },
          variant: { data: { type: "variants", id: variantId } },
        },
      },
    };

    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        Accept: "application/vnd.api+json",
        "Content-Type": "application/vnd.api+json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    if (!res.ok) {
      // Ne logujemo telo zahteva (sadrži email); samo status.
      throw new Error(`Lemon Squeezy checkout failed: HTTP ${res.status}`);
    }
    const json = checkoutResponseSchema.parse(await res.json());
    return { checkoutUrl: json.data.attributes.url, sessionId: json.data.id };
  },

  async refundOrder(providerOrderId: string): Promise<void> {
    const apiKey = env.LEMONSQUEEZY_API_KEY;
    if (!apiKey) throw new PaymentConfigError("LEMONSQUEEZY_API_KEY nije postavljen.");
    if (!/^\d{1,20}$/.test(providerOrderId)) throw new Error("invalid order id");
    // https://docs.lemonsqueezy.com/api/orders/issue-refund — webhook `order_refunded` zatim zatvara pristup.
    const res = await fetch(`https://api.lemonsqueezy.com/v1/orders/${providerOrderId}/refund`, {
      method: "POST",
      headers: { Accept: "application/vnd.api+json", "Content-Type": "application/vnd.api+json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ data: { type: "orders", id: providerOrderId, attributes: {} } }),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Lemon Squeezy refund failed: HTTP ${res.status}`);
  },

  async verifyWebhook(rawBody: string, headers: Headers): Promise<PaymentEvent> {
    const secret = env.LEMONSQUEEZY_WEBHOOK_SECRET;
    if (!secret) throw new PaymentConfigError("LEMONSQUEEZY_WEBHOOK_SECRET nije postavljen.");
    if (!verifyHmacSignature(secret, rawBody, headers.get("x-signature"))) {
      throw new WebhookSignatureError();
    }
    return parseLemonSqueezyEvent(rawBody);
  },
};
