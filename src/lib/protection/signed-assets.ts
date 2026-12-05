import { createHmac, timingSafeEqual } from "node:crypto";
import { hasSupabaseAdmin, protectionSecret } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";
import { protectionConfig } from "./config";

/**
 * Potpisani URL-ovi koji ističu (podrazumevano 1 h) za slike i fajlove materijala.
 * - Putanja u privatnom Supabase bucket-u `materials` (npr. `rosa-khutor/dan-1.jpg`) → Supabase signed URL.
 * - Lokalna putanja (`/images/...`, demo i seed) → naš HMAC proxy `/api/assets/...?exp=&sig=`.
 */
export const MATERIALS_BUCKET = "materials";
/** Lokalne putanje koje proxy sme da posluži (iz `public/`). */
export const LOCAL_ASSET_RE = /^\/images\/[a-z0-9][a-z0-9/_.-]{0,200}\.(?:jpe?g|png|webp|avif)$/i;

const sign = (path: string, exp: number, secret: string) =>
  createHmac("sha256", secret).update(`asset:${path}|${exp}`).digest("base64url").slice(0, 32);

/** Potpisan URL lokalnog fajla (relativan, `/api/assets/...`). */
export function signLocalAssetUrl(path: string, opts: { ttlSec?: number; now?: number; secret?: string } = {}): string {
  const exp = Math.floor((opts.now ?? Date.now()) / 1000) + (opts.ttlSec ?? protectionConfig().assetTtlSec);
  const sig = sign(path, exp, opts.secret ?? protectionSecret());
  return `/api/assets${path}?exp=${exp}&sig=${sig}`;
}

/** Proverava potpis i rok lokalnog URL-a. */
export function verifyLocalAsset(
  path: string,
  exp: string | null,
  sig: string | null,
  opts: { now?: number; secret?: string } = {},
): boolean {
  if (!exp || !sig || !/^\d{1,12}$/.test(exp) || !LOCAL_ASSET_RE.test(path) || path.includes("..")) return false;
  const expNum = Number(exp);
  if (expNum * 1000 <= (opts.now ?? Date.now())) return false;
  const expected = Buffer.from(sign(path, expNum, opts.secret ?? protectionSecret()));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Potpisan URL za sliku/fajl materijala, ili `null` kad nema načina da se potpiše. */
export async function signAssetUrl(path: string | null | undefined, opts: { ttlSec?: number } = {}): Promise<string | null> {
  if (!path) return null;
  const ttlSec = opts.ttlSec ?? protectionConfig().assetTtlSec;
  if (path.startsWith("/")) return LOCAL_ASSET_RE.test(path) ? signLocalAssetUrl(path, { ttlSec }) : null;
  if (/^https?:\/\//.test(path)) return path; // spoljni URL (već javan) ostaje kakav jeste
  if (!hasSupabaseAdmin) return null;
  const { data, error } = await createAdminClient()!.storage.from(MATERIALS_BUCKET).createSignedUrl(path, ttlSec);
  return error ? null : data.signedUrl;
}
