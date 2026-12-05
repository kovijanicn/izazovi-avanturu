import { randomBytes, randomUUID } from "node:crypto";
import type { MerchOrder, MerchWebhookPayload } from "@/types";
import { hmacHex, verifyHmacSignature } from "@/lib/payments/provider";

/**
 * Webhook ka partneru (`order.created`, `order.cancelled`).
 * Zaglavlja: `X-IA-Event`, `X-IA-Delivery` (id), `X-IA-Signature: t=<unix s>,v1=<hex>`,
 * gde je v1 = HMAC-SHA256(tajna, `${t}.${telo}`). Partner odbija potpis stariji od 5 minuta.
 */
export const SIGNATURE_HEADER = "X-IA-Signature";
export const SIGNATURE_TOLERANCE_SEC = 300;

export const generateWebhookSecret = () => `whsec_${randomBytes(24).toString("hex")}`;

export function signWebhook(secret: string, body: string, timestampSec: number): string {
  return `t=${timestampSec},v1=${hmacHex(secret, `${timestampSec}.${body}`)}`;
}

/** Provera potpisa (za testove i kao primer partneru u docs/partner-api.md). */
export function verifyWebhookSignature(
  secret: string,
  body: string,
  header: string | null,
  nowSec = Math.floor(Date.now() / 1000),
  toleranceSec = SIGNATURE_TOLERANCE_SEC,
): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.trim().split("=") as [string, string]));
  const t = Number(parts.t);
  if (!Number.isFinite(t) || !parts.v1) return false;
  if (Math.abs(nowSec - t) > toleranceSec) return false;
  return verifyHmacSignature(secret, `${t}.${body}`, parts.v1);
}

export function webhookPayload(type: MerchWebhookPayload["type"], order: MerchOrder, now = new Date()): MerchWebhookPayload {
  return { id: randomUUID(), type, createdAt: now.toISOString(), data: { order } };
}

/** Šalje webhook (jedan pokušaj, 5 s). Vraća HTTP status ili `null` za mrežnu grešku. */
export async function deliverWebhook(
  url: string,
  secret: string,
  payload: MerchWebhookPayload,
  fetchImpl: typeof fetch = fetch,
): Promise<number | null> {
  const body = JSON.stringify(payload);
  const t = Math.floor(Date.now() / 1000);
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "IzazoviAvanturu-Webhook/1",
        "X-IA-Event": payload.type,
        "X-IA-Delivery": payload.id,
        [SIGNATURE_HEADER]: signWebhook(secret, body, t),
      },
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    });
    return res.status;
  } catch (err) {
    console.warn(`merch webhook ${payload.type} failed:`, (err as Error).message);
    return null;
  }
}
