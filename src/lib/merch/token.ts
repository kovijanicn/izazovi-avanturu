import { createHash } from "node:crypto";
import { merchSecret } from "@/lib/env";
import { hmacHex, verifyHmacSignature } from "@/lib/payments/provider";

/**
 * Token za stranicu statusa porudžbine (link iz mejla, bez naloga): HMAC-SHA256(id porudžbine).
 * Ne ističe; menja se samo promenom `MERCH_SECRET`. U bazi stoji samo SHA-256 tokena
 * (`merch_orders.status_token_hash`), da bi i RPC `merch_order_by_token` radio bez tajne.
 */
export function statusToken(orderId: string, secret = merchSecret()): string {
  return hmacHex(secret, `merch-status:${orderId}`);
}

export function verifyStatusToken(orderId: string, token: string | null | undefined, secret = merchSecret()): boolean {
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return false;
  return verifyHmacSignature(secret, `merch-status:${orderId}`, token);
}

export const sha256Hex = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");

export const statusPath = (orderId: string, token: string) => `/merch/porudzbina/${orderId}?t=${token}`;
