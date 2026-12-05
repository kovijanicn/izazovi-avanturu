import type { Purchase } from "@/types";

/**
 * Demo registar (memorija servera): kupci i kupovine koje je server video. U demo režimu kupovine
 * žive u kolačiću kupca, pa admin (pregled kupovina, povraćaj, otisak u tekstu) vidi samo ono što
 * je prošlo kroz ovu instancu. Sa Supabase-om se ne koristi za odluke, samo kao dopuna.
 */
export interface KnownPurchase extends Purchase {
  userId: string;
}

interface Registry {
  users: Map<string, string>; // userId → email
  purchases: Map<string, KnownPurchase>;
  /** Kupovine koje je admin refundirao u demo režimu (kolačić kupca se ne može izmeniti sa strane). */
  revoked: Map<string, string>; // purchaseId → refundedAt
}
const g = globalThis as typeof globalThis & { __iaRegistry?: Registry };
const reg = (): Registry => (g.__iaRegistry ??= { users: new Map(), purchases: new Map(), revoked: new Map() });

export function rememberUser(userId: string, email: string) {
  if (!email) return;
  const r = reg();
  if (r.users.size > 20_000) r.users.clear();
  r.users.set(userId, email);
}

export function rememberPurchases(userId: string, purchases: Purchase[]) {
  const r = reg();
  if (r.purchases.size > 50_000) r.purchases.clear();
  for (const p of purchases) r.purchases.set(p.id, { ...p, userId });
}

export const knownUsers = () => [...reg().users].map(([userId, email]) => ({ userId, email }));
export const knownPurchases = () => [...reg().purchases.values()];
export const knownEmail = (userId: string) => reg().users.get(userId) ?? null;

export const markDemoRefunded = (purchaseId: string, at: string) => void reg().revoked.set(purchaseId, at);
export const demoRefundedAt = (purchaseId: string) => reg().revoked.get(purchaseId) ?? null;

/** Samo testovi. */
export const resetRegistry = () => void (g.__iaRegistry = undefined);
