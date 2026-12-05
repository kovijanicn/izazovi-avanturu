import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import type { z } from "zod";
import type { AdminStatus } from "@/types";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { AdminDataError } from "@/lib/db/admin";
import { env, hasSupabase, hasSupabaseAdmin, isDemo } from "@/lib/env";
import { TEST_LOGIN_EMAIL } from "@/lib/test-login";
import { zodIssues } from "@/lib/validation/admin";

/** Emailovi administratora iz `ADMIN_EMAILS` (mala slova). */
export function adminEmails(raw = env.ADMIN_EMAILS): string[] {
  return (raw ?? "")
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Admin: email u ADMIN_EMAILS. U demo režimu bez ADMIN_EMAILS svaki prijavljen korisnik (samo memorija),
 * a test nalog (`TEST_LOGIN_EMAIL`) je u demo režimu uvek admin.
 */
export function isAdminEmail(email: string | null | undefined, list = adminEmails(), demo = isDemo): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (demo && normalized === TEST_LOGIN_EMAIL) return true;
  if (list.length === 0) return demo;
  return list.includes(normalized);
}

export type AdminMode = AdminStatus["mode"];

export function adminMode(): AdminMode {
  if (!hasSupabase) return "demo-memory";
  return hasSupabaseAdmin ? "supabase" : "read-only";
}

const MESSAGES: Record<AdminMode, string> = {
  supabase: "Izmene se čuvaju u bazi i vidljive su posetiocima posle osvežavanja stranice.",
  "demo-memory":
    "Demo režim: izmene žive samo u memoriji servera i nestaju posle restarta. Za trajno čuvanje podesi Supabase (docs/setup-nalozi.md).",
  "read-only": "Samo čitanje: nedostaje SUPABASE_SERVICE_ROLE_KEY, pa server ne može da upisuje u bazu.",
};

export async function getAdminStatus(): Promise<AdminStatus> {
  const user = await getCurrentUser();
  const mode = adminMode();
  return { isAdmin: isAdminEmail(user?.email), mode, writable: mode !== "read-only", message: MESSAGES[mode] };
}

/** Za admin rute: vraća admin korisnika ili gotov odgovor sa greškom (401/403/503). */
export async function requireAdmin(opts: { write?: boolean } = {}): Promise<{ user: CurrentUser } | { response: NextResponse }> {
  const headers = { "Cache-Control": "no-store" };
  const user = await getCurrentUser();
  if (!user) return { response: NextResponse.json({ error: "unauthorized" }, { status: 401, headers }) };
  if (!isAdminEmail(user.email)) return { response: NextResponse.json({ error: "forbidden" }, { status: 403, headers }) };
  if (opts.write && adminMode() === "read-only") {
    return { response: NextResponse.json({ error: "read_only", message: MESSAGES["read-only"] }, { status: 503, headers }) };
  }
  return { user };
}

/** Osvežava ISR stranice posle izmene putovanja (početna, putovanje, pregled materijala). */
export function revalidateTrip(...slugs: (string | null | undefined)[]): void {
  try {
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    for (const slug of new Set(slugs.filter(Boolean))) {
      revalidatePath(`/trip/${slug}`);
      revalidatePath(`/api/materials/${slug}/preview`);
      revalidatePath(`/api/trips/${slug}`);
    }
    revalidatePath("/api/trips");
  } catch (err) {
    // Van Next zahteva (testovi) revalidatePath nije dostupan.
    console.warn("revalidate skipped:", (err as Error).message);
  }
}

const NO_STORE = { "Cache-Control": "no-store" };

export const adminJson = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

export const invalidBody = (error?: z.ZodError) =>
  adminJson({ error: "invalid_body", issues: error ? zodIssues(error) : [] }, 400);

/** Pretvara greške iz admin skladišta u HTTP odgovore. */
export function adminErrorResponse(err: unknown): NextResponse {
  if (err instanceof AdminDataError) {
    const status = { not_found: 404, slug_taken: 409, has_purchases: 409, read_only: 503 }[err.code];
    return adminJson({ error: err.code }, status);
  }
  if (err instanceof Error && err.name === "ValidationError") {
    return adminJson({ error: "invalid_body", issues: [{ path: "", message: err.message }] }, 400);
  }
  console.error("admin error:", (err as Error).message);
  return adminJson({ error: "store_failed" }, 500);
}
