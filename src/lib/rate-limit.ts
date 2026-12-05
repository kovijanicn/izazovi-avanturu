import { NextResponse } from "next/server";
import { env } from "@/lib/env";

/**
 * Ograničenje broja zahteva (fiksni prozor).
 * - Podrazumevano u memoriji procesa (po serverless instanci; dovoljno protiv grubog spama).
 * - Sa `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`: deljeno preko Upstash Redis REST API-ja.
 * Ako Upstash ne odgovori, zahtev prolazi (fail-open), da kupovina nikad ne padne zbog limitera.
 */
export interface RateLimitRule {
  /** Ime pravila (deo ključa), npr. "checkout-ip". */
  name: string;
  limit: number;
  windowSec: number;
}

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
}

export const RULES = {
  checkoutIp: { name: "checkout-ip", limit: 10, windowSec: 60 },
  checkoutEmail: { name: "checkout-email", limit: 5, windowSec: 600 },
  quoteIp: { name: "quote-ip", limit: 30, windowSec: 60 },
  magicLinkIp: { name: "magic-ip", limit: 5, windowSec: 600 },
  magicLinkEmail: { name: "magic-email", limit: 3, windowSec: 600 },
  devLoginIp: { name: "dev-login-ip", limit: 10, windowSec: 60 },
  confirmIp: { name: "confirm-ip", limit: 20, windowSec: 60 },
  merchOrderIp: { name: "merch-order-ip", limit: 10, windowSec: 600 },
  merchQuoteIp: { name: "merch-quote-ip", limit: 60, windowSec: 60 },
  merchStatusIp: { name: "merch-status-ip", limit: 60, windowSec: 60 },
} satisfies Record<string, RateLimitRule>;

const g = globalThis as typeof globalThis & { __iaRate?: Map<string, { count: number; resetAt: number }> };
const buckets = () => (g.__iaRate ??= new Map());

function memoryHit(key: string, rule: RateLimitRule, now: number): RateLimitResult {
  const map = buckets();
  if (map.size > 10_000) {
    for (const [k, v] of map) if (v.resetAt <= now) map.delete(k);
  }
  let b = map.get(key);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + rule.windowSec * 1000 };
    map.set(key, b);
  }
  b.count += 1;
  return {
    ok: b.count <= rule.limit,
    remaining: Math.max(0, rule.limit - b.count),
    retryAfterSec: Math.max(1, Math.ceil((b.resetAt - now) / 1000)),
  };
}

async function upstashHit(key: string, rule: RateLimitRule, now: number): Promise<RateLimitResult | null> {
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const windowStart = Math.floor(now / (rule.windowSec * 1000));
  const redisKey = `ia:rl:${key}:${windowStart}`;
  try {
    const res = await fetch(`${url.replace(/\/+$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", redisKey], ["EXPIRE", redisKey, String(rule.windowSec + 1)]]),
      cache: "no-store",
      signal: AbortSignal.timeout(800),
    });
    if (!res.ok) return null;
    const [incr] = (await res.json()) as [{ result: number }];
    const count = Number(incr?.result ?? 0);
    const resetAt = (windowStart + 1) * rule.windowSec * 1000;
    return {
      ok: count <= rule.limit,
      remaining: Math.max(0, rule.limit - count),
      retryAfterSec: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    };
  } catch {
    return null;
  }
}

/** Beleži pogodak i vraća da li je dozvoljen. `RATE_LIMIT_DISABLED=1` isključuje (npr. load test na staging-u). */
export async function rateLimit(rule: RateLimitRule, id: string, opts: { now?: number; force?: boolean } = {}): Promise<RateLimitResult> {
  if (env.RATE_LIMIT_DISABLED === "1" && !opts.force) return { ok: true, remaining: rule.limit, retryAfterSec: 0 };
  const now = opts.now ?? Date.now();
  const key = `${rule.name}:${id.toLowerCase().slice(0, 200)}`;
  return (await upstashHit(key, rule, now)) ?? memoryHit(key, rule, now);
}

/** IP klijenta (Vercel postavlja `x-forwarded-for`; prvi u listi je klijent). */
export function clientIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim() || "unknown";
  return headers.get("x-real-ip")?.trim() || "unknown";
}

/** 429 odgovor sa `Retry-After`. */
export function tooManyRequests(result: RateLimitResult): NextResponse {
  return NextResponse.json(
    { error: "rate_limited" },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSec), "Cache-Control": "no-store" } },
  );
}

/** Proverava više pravila redom; vraća 429 odgovor za prvo prekoračeno ili `null`. */
export async function checkLimits(checks: [RateLimitRule, string][]): Promise<NextResponse | null> {
  for (const [rule, id] of checks) {
    const r = await rateLimit(rule, id);
    if (!r.ok) return tooManyRequests(r);
  }
  return null;
}

/** Samo testovi. */
export const resetRateLimits = () => buckets().clear();
