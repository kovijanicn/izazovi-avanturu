import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import type { MerchApiKey } from "@/types";
import { protectionSecret } from "@/lib/env";
import { hmacHex } from "@/lib/payments/provider";
import { clientIp, rateLimit, type RateLimitRule } from "@/lib/rate-limit";
import { bearerKey, verifyApiKey } from "./api-keys";
import { merchStore } from "./store";

/**
 * Omotač za partner API v1: Bearer ključ, ograničenje zahteva i dnevnik poziva.
 * 401 `invalid_api_key` · 429 `rate_limited` (+ `Retry-After`) · svaki poziv se beleži (bez tela).
 */
export const API_RULES = {
  perKey: { name: "partner-api-key", limit: 120, windowSec: 60 },
  perIp: { name: "partner-api-ip", limit: 300, windowSec: 60 },
  badKeyIp: { name: "partner-api-badkey", limit: 20, windowSec: 600 },
} satisfies Record<string, RateLimitRule>;

const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

export const apiJson = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { ...HEADERS, ...extra } });

async function log(req: NextRequest, key: MerchApiKey | null, status: number): Promise<void> {
  try {
    await merchStore().insertLog({
      id: randomUUID(),
      keyId: key?.id ?? null,
      keyPrefix: key?.prefix ?? null,
      method: req.method,
      path: `${req.nextUrl.pathname}${req.nextUrl.search}`.slice(0, 300),
      status,
      createdAt: new Date().toISOString(),
      ipHash: hmacHex(protectionSecret(), `ip:${clientIp(req.headers)}`).slice(0, 32),
    });
  } catch (err) {
    console.warn("partner api log failed:", (err as Error).message);
  }
}

export async function withPartnerApi(req: NextRequest, handler: (key: MerchApiKey) => Promise<NextResponse>): Promise<NextResponse> {
  const ip = clientIp(req.headers);
  const ipCheck = await rateLimit(API_RULES.perIp, ip);
  if (!ipCheck.ok) return apiJson({ error: "rate_limited" }, 429, { "Retry-After": String(ipCheck.retryAfterSec) });

  const key = await verifyApiKey(bearerKey(req.headers.get("authorization")));
  if (!key) {
    // Pogađanje ključeva: posle 20 loših pokušaja za 10 min IP dobija 429.
    const bad = await rateLimit(API_RULES.badKeyIp, ip);
    const res = bad.ok
      ? apiJson({ error: "invalid_api_key" }, 401, { "WWW-Authenticate": 'Bearer realm="partner"' })
      : apiJson({ error: "rate_limited" }, 429, { "Retry-After": String(bad.retryAfterSec) });
    await log(req, null, res.status);
    return res;
  }

  const limit = await rateLimit(API_RULES.perKey, key.id);
  let res: NextResponse;
  if (!limit.ok) {
    res = apiJson({ error: "rate_limited" }, 429, { "Retry-After": String(limit.retryAfterSec) });
  } else {
    try {
      res = await handler(key);
    } catch (err) {
      console.error("partner api error:", (err as Error).message);
      res = apiJson({ error: "store_failed" }, 500);
    }
    res.headers.set("X-RateLimit-Limit", String(API_RULES.perKey.limit));
    res.headers.set("X-RateLimit-Remaining", String(limit.remaining));
  }
  await Promise.all([log(req, key, res.status), merchStore().touchKey(key.id, new Date().toISOString()).catch(() => {})]);
  return res;
}
