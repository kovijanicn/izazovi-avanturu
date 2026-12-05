import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type { MerchApiKey, MerchApiKeyCreated } from "@/types";
import { merchStore, type StoredApiKey } from "./store";
import { sha256Hex } from "./token";

/**
 * API ključevi partnera: `iap_` + 40 znakova base62. U bazi stoji samo SHA-256 (ključ ima ~238 bita
 * entropije, pa spor heš nije potreban), a ceo ključ se prikazuje jednom, pri pravljenju.
 */
export const API_KEY_PREFIX = "iap_";
const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

export function generateApiKey(): string {
  const bytes = randomBytes(40);
  let out = "";
  for (const b of bytes) out += ALPHABET[b % 62];
  return `${API_KEY_PREFIX}${out}`;
}

export const hashApiKey = (key: string) => sha256Hex(`ia-partner-key:${key}`);
export const keyPrefix = (key: string) => key.slice(0, 12);

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- izbacuje tajno polje
const publicKey = ({ hash: _h, ...k }: StoredApiKey): MerchApiKey => k;

export async function createApiKey(name: string, now = new Date()): Promise<MerchApiKeyCreated> {
  const secret = generateApiKey();
  const key: StoredApiKey = {
    id: randomUUID(),
    name,
    prefix: keyPrefix(secret),
    hash: hashApiKey(secret),
    createdAt: now.toISOString(),
    lastUsedAt: null,
    revokedAt: null,
  };
  await merchStore().insertKey(key);
  return { key: publicKey(key), secret };
}

export async function listApiKeys(): Promise<MerchApiKey[]> {
  return (await merchStore().listKeys()).map(publicKey);
}

/** Izvlači ključ iz `Authorization: Bearer iap_…`. */
export function bearerKey(header: string | null): string | null {
  const m = /^Bearer\s+(\S+)$/i.exec(header?.trim() ?? "");
  if (!m || !m[1].startsWith(API_KEY_PREFIX) || m[1].length > 100) return null;
  return m[1];
}

/** Proverava ključ: heš + poređenje u konstantnom vremenu; opozvan ključ ne važi. */
export async function verifyApiKey(key: string | null): Promise<MerchApiKey | null> {
  if (!key) return null;
  const hash = hashApiKey(key);
  const found = await merchStore().findKeyByHash(hash);
  if (!found || found.revokedAt) return null;
  const a = Buffer.from(found.hash, "hex");
  const b = Buffer.from(hash, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return publicKey(found);
}
