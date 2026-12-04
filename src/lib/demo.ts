import { createHash } from "node:crypto";
import { z } from "zod";
import type { Purchase } from "@/types";
import { demoSecret, env } from "@/lib/env";
import { signPayload, verifyPayload } from "@/lib/signing";

/**
 * Demo režim: korisnik i kupovine žive u potpisanim httpOnly kolačićima, pa rade i na
 * serverless produkciji (više instanci) bez baze.
 */
export const DEMO_USER_COOKIE = "ia_demo_user";
export const DEMO_PURCHASES_COOKIE = "ia_demo_purchases";
const MAX_PURCHASES = 50;

export const demoCookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
});

export const emailSchema = z.preprocess(
  (v) => (typeof v === "string" ? v.trim().toLowerCase() : v),
  z.email().max(254),
);

/** Stabilan UUID-oblik id izveden iz stringa (demo korisnik, demo kupovina). */
export function stableId(namespace: string, value: string): string {
  const h = createHash("sha256").update(`${namespace}:${value}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export const demoUserId = (email: string) => stableId("ia-demo", email);

// ───────────── korisnik ─────────────
const userSchema = z.object({ e: emailSchema });

export function encodeDemoUser(email: string): string {
  return signPayload({ e: email }, demoSecret());
}

/** Email iz potpisanog kolačića ili `null` (falsifikovan / neispravan). */
export function decodeDemoUser(token: string | undefined | null): string | null {
  return verifyPayload(token, demoSecret(), userSchema)?.e ?? null;
}

// ───────────── kupovine ─────────────
const purchaseSchema = z.object({
  id: z.string(),
  tripId: z.string(),
  status: z.enum(["pending", "paid", "refunded"]),
  createdAt: z.string(),
});
const purchasesSchema = z.object({ u: z.string(), p: z.array(purchaseSchema).max(MAX_PURCHASES) });
export type DemoPurchases = z.infer<typeof purchasesSchema>;

export function encodeDemoPurchases(userId: string, purchases: Purchase[]): string {
  return signPayload({ u: userId, p: purchases.slice(-MAX_PURCHASES) }, demoSecret());
}

/** Kupovine iz kolačića za datog korisnika; prazno ako je kolačić tuđ, falsifikovan ili ga nema. */
export function decodeDemoPurchases(token: string | undefined | null, userId: string): Purchase[] {
  const data = verifyPayload(token, demoSecret(), purchasesSchema);
  return data && data.u === userId ? data.p : [];
}
