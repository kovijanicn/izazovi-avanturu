import { z } from "zod";
import type { Purchase } from "@/types";
import { sanitizeNextPath } from "@/lib/auth";
import { emailSchema } from "@/lib/demo";
import { demoSecret, hasSupabaseAdmin, isDemo, siteUrl } from "@/lib/env";
import { signPayload, verifyPayload } from "@/lib/signing";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Linkovi za pristup iz mejla (magic link). Vode na `/auth/confirm`.
 * - Supabase: `auth.admin.generateLink({ type: "magiclink" })` → `token_hash` (jednokratan, važi ~1 h).
 * - Demo: potpisan token sa emailom (i opciono kupovinom, da pristup radi i u drugom browseru).
 */
export const DEMO_LINK_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const demoPurchaseSchema = z.object({
  id: z.string(),
  tripId: z.string(),
  status: z.enum(["pending", "paid", "refunded"]),
  createdAt: z.string(),
});
const demoLinkSchema = z.object({
  k: z.literal("access"),
  e: emailSchema,
  x: z.number().int(),
  p: demoPurchaseSchema.optional(),
});
export type DemoAccessToken = z.infer<typeof demoLinkSchema>;

export class AccessLinkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccessLinkError";
  }
}

export function encodeDemoAccessToken(email: string, purchase?: Purchase, now = Date.now()): string {
  const data: DemoAccessToken = { k: "access", e: email, x: now + DEMO_LINK_TTL_MS, ...(purchase ? { p: purchase } : {}) };
  return signPayload(data, demoSecret());
}

/** Podaci iz demo tokena ili `null` (neispravan, falsifikovan ili istekao). */
export function decodeDemoAccessToken(token: string | null | undefined, now = Date.now()): DemoAccessToken | null {
  const data = verifyPayload(token, demoSecret(), demoLinkSchema);
  return data && data.x > now ? data : null;
}

export interface AccessLinkInput {
  email: string;
  /** Relativna putanja posle prijave, npr. `/moja-putovanja/rosa-khutor`. */
  next: string;
  /** Origin zahteva (kad `NEXT_PUBLIC_SITE_URL` nije postavljen). */
  origin?: string;
  /** Samo demo: kupovina koja se upisuje u kolačić browsera koji otvori link. */
  demoPurchase?: Purchase;
}

/** Apsolutni URL za prijavu jednim klikom. Baca `AccessLinkError` kad nema ni Supabase admina ni demo-a. */
export async function createAccessLink({ email, next, origin, demoPurchase }: AccessLinkInput): Promise<string> {
  const base = siteUrl(origin);
  const safeNext = sanitizeNextPath(next, "/account");

  if (hasSupabaseAdmin) {
    const db = createAdminClient()!;
    const { data, error } = await db.auth.admin.generateLink({ type: "magiclink", email });
    const hash = data?.properties?.hashed_token;
    if (error || !hash) throw new AccessLinkError(`generateLink: ${error?.message ?? "no token"}`);
    const qs = new URLSearchParams({ token_hash: hash, type: "magiclink", next: safeNext });
    return `${base}/auth/confirm?${qs}`;
  }

  if (isDemo) {
    const qs = new URLSearchParams({ demo: encodeDemoAccessToken(email, demoPurchase), next: safeNext });
    return `${base}/auth/confirm?${qs}`;
  }
  throw new AccessLinkError("Nema načina za magic link: podesi SUPABASE_SERVICE_ROLE_KEY ili uključi demo režim.");
}
