import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import type { DeviceInfo } from "@/types";
import { env, protectionSecret, siteUrl } from "@/lib/env";
import { signPayload, verifyPayload } from "@/lib/signing";
import { sendEmailSafe } from "@/lib/email";
import { newDeviceEmail } from "@/lib/email/templates";
import { protectionConfig } from "./config";
import { protectionStore, type DeviceRecord } from "./store";

/**
 * Najviše N aktivnih uređaja po nalogu (podrazumevano 3).
 * Uređaj = potpisan httpOnly kolačić `ia_device` ({ d: id uređaja, u: korisnik }).
 * Prijava registruje uređaj; kad ih je više od N, odjavljuje se onaj koji je najduže neaktivan.
 * `getCurrentUser()` vraća `null` za odjavljen uređaj.
 */
export const DEVICE_COOKIE = "ia_device";

const cookieSchema = z.object({ d: z.string().min(8).max(64), u: z.string().min(1).max(64) });

export const deviceCookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 400,
});

export function encodeDeviceCookie(deviceId: string, userId: string): string {
  return signPayload({ d: deviceId, u: userId }, protectionSecret());
}

export function decodeDeviceCookie(token: string | null | undefined): { deviceId: string; userId: string } | null {
  const data = verifyPayload(token, protectionSecret(), cookieSchema);
  return data ? { deviceId: data.d, userId: data.u } : null;
}

/** Čitljiv naziv uređaja iz user agenta, npr. „iPhone · Safari". */
export function deviceNameFromUa(ua: string | null | undefined): string {
  const s = ua ?? "";
  const os = /iPhone/.test(s)
    ? "iPhone"
    : /iPad/.test(s)
      ? "iPad"
      : /Android/.test(s)
        ? "Android"
        : /Macintosh|Mac OS X/.test(s)
          ? "Mac"
          : /Windows/.test(s)
            ? "Windows"
            : /CrOS/.test(s)
              ? "Chromebook"
              : /Linux/.test(s)
                ? "Linux"
                : null;
  const browser = /Edg\//.test(s)
    ? "Edge"
    : /OPR\/|Opera/.test(s)
      ? "Opera"
      : /Firefox\/|FxiOS/.test(s)
        ? "Firefox"
        : /SamsungBrowser/.test(s)
          ? "Samsung Internet"
          : /Chrome\/|CriOS/.test(s)
            ? "Chrome"
            : /Safari\//.test(s)
              ? "Safari"
              : null;
  if (os && browser) return `${os} · ${browser}`;
  return os ?? browser ?? "Nepoznat uređaj";
}

// Kratak keš statusa (getCurrentUser se zove često; Supabase upit samo jednom u 30 s po uređaju).
type Status = "active" | "revoked" | "unknown";
const g = globalThis as typeof globalThis & { __iaDeviceCache?: Map<string, { status: Status; at: number; touchedAt: number }> };
const cache = () => (g.__iaDeviceCache ??= new Map());
const CACHE_MS = 30_000;
const TOUCH_MS = 5 * 60_000;

function forgetUser(userId: string) {
  for (const k of cache().keys()) if (k.startsWith(`${userId}:`)) cache().delete(k);
}

async function lookup(userId: string, deviceId: string, now = Date.now()): Promise<Status> {
  const key = `${userId}:${deviceId}`;
  const hit = cache().get(key);
  if (hit && now - hit.at < CACHE_MS) return hit.status;
  const rec = await protectionStore().getDevice(userId, deviceId);
  const status: Status = !rec ? "unknown" : rec.revokedAt ? "revoked" : "active";
  cache().set(key, { status, at: now, touchedAt: hit?.touchedAt ?? 0 });
  return status;
}

async function currentCookie(userId: string) {
  const parsed = decodeDeviceCookie((await cookies()).get(DEVICE_COOKIE)?.value);
  return parsed && parsed.userId === userId ? parsed : null;
}

/**
 * Da li je uređaj iz kolačića odjavljen za ovog korisnika. Bez kolačića (stara sesija) → `false`.
 * Nepoznat uređaj: sa Supabase-om je odjavljen (red je obrisan), u memoriji nije (restart servera).
 * Greška skladišta → `false` (prijava ne pada zbog zaštite).
 */
export async function isDeviceRevoked(userId: string): Promise<boolean> {
  try {
    const c = await currentCookie(userId);
    if (!c) return false;
    const status = await lookup(userId, c.deviceId);
    if (status === "revoked") return true;
    return status === "unknown" && protectionStore().kind === "supabase";
  } catch (err) {
    console.error("device check failed:", (err as Error).message);
    return false;
  }
}

export interface RegisterResult {
  deviceId: string;
  revoked: DeviceRecord[];
}

/**
 * Prijava na ovom uređaju: postojeći aktivan uređaj se samo osveži, inače se pravi nov
 * (kolačić `ia_device`) i po potrebi odjavljuje najduže neaktivan. Mejl kad je neko odjavljen.
 * Zove se samo iz route handlera (postavlja kolačić).
 */
export async function registerDevice(
  user: { id: string; email: string },
  userAgent: string | null,
  opts: { origin?: string; now?: Date; response?: { cookies: { set: (name: string, value: string, o: ReturnType<typeof deviceCookieOptions>) => unknown } } } = {},
): Promise<RegisterResult | null> {
  const now = opts.now ?? new Date();
  const at = now.toISOString();
  const store = protectionStore();
  try {
    const existing = await currentCookie(user.id);
    if (existing) {
      const rec = await store.getDevice(user.id, existing.deviceId);
      if (rec && !rec.revokedAt) {
        await store.touchDevice(user.id, existing.deviceId, at);
        return { deviceId: existing.deviceId, revoked: [] };
      }
    }

    const deviceId = randomUUID();
    const ua = userAgent?.slice(0, 400) ?? null;
    await store.insertDevice({ id: deviceId, userId: user.id, name: deviceNameFromUa(ua), userAgent: ua, createdAt: at, lastSeenAt: at, revokedAt: null });
    const value = encodeDeviceCookie(deviceId, user.id);
    if (opts.response) opts.response.cookies.set(DEVICE_COOKIE, value, deviceCookieOptions());
    else (await cookies()).set(DEVICE_COOKIE, value, deviceCookieOptions());

    const active = await store.listDevices(user.id); // najskorije viđeni prvi
    const max = protectionConfig().maxDevices;
    const others = active.filter((d) => d.id !== deviceId);
    const toRevoke = others.length >= max ? others.slice(max - 1) : [];
    if (toRevoke.length) {
      await store.revokeDevices(user.id, toRevoke.map((d) => d.id), at);
      forgetUser(user.id);
      if (user.email) {
        await sendEmailSafe(
          newDeviceEmail({
            to: user.email,
            deviceName: deviceNameFromUa(ua),
            revokedNames: toRevoke.map((d) => d.name),
            maxDevices: max,
            accountUrl: `${siteUrl(opts.origin)}/account`,
          }),
        );
      }
    }
    cache().set(`${user.id}:${deviceId}`, { status: "active", at: now.getTime(), touchedAt: now.getTime() });
    return { deviceId, revoked: toRevoke };
  } catch (err) {
    console.error("device register failed:", (err as Error).message);
    return null;
  }
}

/**
 * Za route handlere prijavljenog korisnika (`/api/me`, materijali): registruje uređaj ako ga nema
 * (stara sesija) i osvežava „poslednji put viđen" najviše jednom u 5 minuta.
 */
export async function touchCurrentDevice(user: { id: string; email: string }, userAgent: string | null, origin?: string): Promise<void> {
  try {
    const c = await currentCookie(user.id);
    if (!c) {
      await registerDevice(user, userAgent, { origin });
      return;
    }
    const key = `${user.id}:${c.deviceId}`;
    const hit = cache().get(key);
    const now = Date.now();
    if (hit && now - hit.touchedAt < TOUCH_MS) return;
    await protectionStore().touchDevice(user.id, c.deviceId, new Date(now).toISOString());
    cache().set(key, { status: hit?.status ?? "active", at: hit?.at ?? 0, touchedAt: now });
  } catch (err) {
    console.error("device touch failed:", (err as Error).message);
  }
}

export async function listDevicesForUser(userId: string): Promise<DeviceInfo[]> {
  const c = await currentCookie(userId);
  const list = await protectionStore().listDevices(userId);
  return list.map((d) => ({ id: d.id, name: d.name, createdAt: d.createdAt, lastSeenAt: d.lastSeenAt, current: d.id === c?.deviceId }));
}

/** Odjavljuje jedan uređaj. `false` ako ne postoji (ili je već odjavljen). */
export async function revokeDevice(userId: string, deviceId: string): Promise<boolean> {
  const n = await protectionStore().revokeDevices(userId, [deviceId], new Date().toISOString());
  forgetUser(userId);
  return n > 0;
}

/** Odjavljuje sve uređaje korisnika (i ovaj) i briše kolačić uređaja. */
export async function revokeAllDevices(userId: string): Promise<number> {
  const n = await protectionStore().revokeDevices(userId, "all", new Date().toISOString());
  forgetUser(userId);
  (await cookies()).delete(DEVICE_COOKIE);
  return n;
}

/** Samo testovi. */
export const clearDeviceCache = () => cache().clear();
