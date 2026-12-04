import type { CurrentUser } from "@/lib/auth";
import { demoUserId } from "@/lib/demo";
import { hasSupabaseAdmin, isDemo } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Tihi nalozi za kupovinu samo sa emailom (B1).
 * - Supabase: postojeći korisnik po emailu (tabela `profiles`), inače `auth.admin.createUser`
 *   sa potvrđenim emailom. Prijava je moguća tek preko magic linka iz mejla.
 * - Demo: id izveden iz emaila (isti kao kod `/api/dev-login`).
 */
export class AccountStoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccountStoreError";
  }
}

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

async function findUserIdByEmail(email: string): Promise<string | null> {
  const db = createAdminClient();
  if (!db) return null;
  const { data, error } = await db.from("profiles").select("id").eq("email", email).limit(1).maybeSingle();
  if (error) throw new AccountStoreError(`profiles lookup: ${error.message}`);
  return (data as { id: string } | null)?.id ?? null;
}

/** Vraća (ili tiho pravi) korisnika za dati email. Baca `AccountStoreError` ako nema skladišta naloga. */
export async function ensureUserForEmail(rawEmail: string): Promise<CurrentUser> {
  const email = normalizeEmail(rawEmail);
  if (!hasSupabaseAdmin) {
    if (isDemo) return { id: demoUserId(email), email };
    throw new AccountStoreError("Nema skladišta naloga: podesi SUPABASE_SERVICE_ROLE_KEY ili uključi demo režim.");
  }
  const db = createAdminClient()!;

  const existing = await findUserIdByEmail(email);
  if (existing) return { id: existing, email };

  const created = await db.auth.admin.createUser({ email, email_confirm: true });
  if (created.data.user) return { id: created.data.user.id, email };

  // Već postoji (trka dva zahteva ili korisnik bez profila): generateLink vraća postojećeg korisnika.
  const link = await db.auth.admin.generateLink({ type: "magiclink", email });
  if (link.data.user) return { id: link.data.user.id, email };
  throw new AccountStoreError(`createUser: ${created.error?.message ?? link.error?.message ?? "unknown"}`);
}

/** Email korisnika po id-u (za mejlove iz webhook-a). `null` ako nije poznat. */
export async function getUserEmail(userId: string): Promise<string | null> {
  const db = createAdminClient();
  if (!db) return null;
  const { data, error } = await db.from("profiles").select("email").eq("id", userId).maybeSingle();
  if (error) throw new AccountStoreError(`profiles lookup: ${error.message}`);
  return (data as { email: string } | null)?.email || null;
}
