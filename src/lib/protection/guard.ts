import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import type { LockedError } from "@/types";
import { protectionSecret } from "@/lib/env";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { protectionConfig } from "./config";
import { lockAccount, lockedBody, lockedResponse } from "./locks";
import { protectionStore, type AccessKind } from "./store";

/**
 * Čuvar materijala: svaki zahtev za plaćeni sadržaj (stranica, pregled, dan, video, PDF) prolazi ovde.
 * 1. zaključan nalog → 423
 * 2. ograničenja po nalogu (sat, dnevno, dani na minut) → prekoračenje zaključava nalog
 * 3. dnevnik pristupa (heš IP-a, zemlja, user agent) + detekcija deljenja → zaključava i označava
 * Greška skladišta ne obara pristup kupcu (fail-open), samo se loguje.
 */

export type GuardResult = { ok: true } | { ok: false; locked: LockedError } | { ok: false; retryAfterSec: number };

export interface GuardInput {
  user: { id: string; email: string };
  headers: Headers;
  kind: AccessKind;
  tripId: string | null;
  dayNumber?: number | null;
  origin?: string;
  now?: Date;
}

/** HMAC IP adrese (sirova IP se nikad ne čuva). */
export const hashIp = (ip: string) => createHmac("sha256", protectionSecret()).update(`ip:${ip}`).digest("hex").slice(0, 24);

/** Zemlja iz Vercel geo zaglavlja (dvoslovni kod) ili `null` lokalno. */
export function countryFrom(headers: Headers): string | null {
  const c = headers.get("x-vercel-ip-country")?.trim().toUpperCase();
  return c && /^[A-Z]{2}$/.test(c) ? c : null;
}

/** Da li pristup u poslednja 24 h liči na deljenje naloga. */
export function looksShared(entries: { ipHash: string; country: string | null }[], cfg = protectionConfig().sharing) {
  const ips = new Set(entries.map((e) => e.ipHash));
  const countries = new Set(entries.map((e) => e.country).filter(Boolean));
  if (countries.size > cfg.maxCountries) return `${countries.size} drzava u 24 h`;
  if (ips.size > cfg.maxIps) return `${ips.size} IP adresa u 24 h`;
  return null;
}

// Detekcija deljenja se računa samo kad se pojavi nova kombinacija (IP, zemlja) za korisnika u ovoj instanci.
const g = globalThis as typeof globalThis & { __iaSeenAccess?: Map<string, number> };
const seen = () => (g.__iaSeenAccess ??= new Map());
const SEEN_MS = 10 * 60_000;

export async function guardMaterials(input: GuardInput): Promise<GuardResult> {
  const now = input.now ?? new Date();
  const store = protectionStore();
  const cfg = protectionConfig();
  const { user } = input;

  try {
    const lock = await store.activeLock(user.id, now);
    if (lock) return { ok: false, locked: lockedBody(lock, user.email) };

    // Posle otključavanja brojači kreću od nule (nov ključ).
    const lastUnlock = await store.lastUnlockAt(user.id);
    const gen = lastUnlock ? Date.parse(lastUnlock) : 0;
    const id = `${user.id}:${gen}`;
    const rules = [cfg.limits.hour, cfg.limits.daily, ...(input.kind === "day" ? [cfg.limits.daysPerMin] : [])];
    for (const rule of rules) {
      const r = await rateLimit(rule, id, { now: now.getTime() });
      if (!r.ok) {
        const rec = await lockAccount({ user, reason: "rate", details: `${rule.name} > ${rule.limit}`, origin: input.origin, now });
        return { ok: false, locked: lockedBody(rec, user.email) };
      }
    }

    const ipHash = hashIp(clientIp(input.headers));
    const country = countryFrom(input.headers);
    await store.logAccess({
      userId: user.id,
      tripId: input.tripId,
      kind: input.kind,
      dayNumber: input.dayNumber ?? null,
      ipHash,
      country,
      userAgent: input.headers.get("user-agent")?.slice(0, 300) ?? null,
      at: now.toISOString(),
    });

    const key = `${user.id}:${ipHash}:${country ?? ""}`;
    const last = seen().get(key);
    if (!last || now.getTime() - last > SEEN_MS) {
      if (seen().size > 50_000) seen().clear();
      seen().set(key, now.getTime());
      const since = new Date(Math.max(now.getTime() - cfg.sharing.windowMs, gen)).toISOString();
      const shared = looksShared(await store.recentAccess(user.id, since));
      if (shared) {
        const rec = await lockAccount({ user, reason: "sharing", details: shared, flagged: true, origin: input.origin, now });
        return { ok: false, locked: lockedBody(rec, user.email) };
      }
    }
    return { ok: true };
  } catch (err) {
    console.error("materials guard failed:", (err as Error).message);
    return { ok: true };
  }
}

/** Odgovor za neuspešnu proveru (423 ili 429). */
export function guardResponse(result: Exclude<GuardResult, { ok: true }>): NextResponse {
  if ("locked" in result) return lockedResponse(result.locked);
  return tooManyRequests({ ok: false, remaining: 0, retryAfterSec: result.retryAfterSec });
}

/** Samo testovi. */
export const resetGuardCache = () => seen().clear();
