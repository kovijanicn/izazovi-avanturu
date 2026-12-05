import { NextResponse } from "next/server";
import type { MerchRole, PartnerStatus } from "@/types";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { env, hasSupabase, hasSupabaseAdmin, isDemo } from "@/lib/env";
import { TEST_LOGIN_EMAIL } from "@/lib/test-login";

/** Emailovi partnera iz `PARTNER_EMAILS` (mala slova). */
export function partnerEmails(raw = env.PARTNER_EMAILS): string[] {
  return (raw ?? "")
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Partner: email u `PARTNER_EMAILS`; u demo režimu i test nalog (`test`/`test`). */
export function isPartnerEmail(email: string | null | undefined, list = partnerEmails(), demo = isDemo): boolean {
  if (!email) return false;
  const e = email.trim().toLowerCase();
  if (demo && e === TEST_LOGIN_EMAIL) return true;
  return list.includes(e);
}

/** Uloga u konzoli: partner menja; admin (art direktor) samo čita i vidi pregled prodaje. */
export function merchRole(email: string | null | undefined): MerchRole | null {
  if (isPartnerEmail(email)) return "partner";
  if (isAdminEmail(email)) return "admin";
  return null;
}

type Mode = PartnerStatus["mode"];
const mode = (): Mode => (!hasSupabase ? "demo-memory" : hasSupabaseAdmin ? "supabase" : "read-only");
const MESSAGES: Record<Mode, string> = {
  supabase: "",
  "demo-memory":
    "Demo režim: porudžbine i izmene žive u memoriji servera i nestaju posle restarta. Partner u demo-u je „Primer Partner d.o.o.\".",
  "read-only": "Samo čitanje: nedostaje SUPABASE_SERVICE_ROLE_KEY.",
};

export async function getPartnerStatus(): Promise<PartnerStatus> {
  const user = await getCurrentUser();
  const role = merchRole(user?.email);
  const m = mode();
  return { role, writable: role === "partner" && m !== "read-only", email: user?.email ?? null, mode: m, message: MESSAGES[m] };
}

const NO_STORE = { "Cache-Control": "no-store" };

/** Za rute konzole: partner (ili admin za čitanje). `write` traži partnera i upisivo skladište. */
export async function requirePartner(
  opts: { write?: boolean } = {},
): Promise<{ user: CurrentUser; role: MerchRole } | { response: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) return { response: NextResponse.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE }) };
  const role = merchRole(user.email);
  if (!role) return { response: NextResponse.json({ error: "forbidden" }, { status: 403, headers: NO_STORE }) };
  if (opts.write) {
    if (role !== "partner") return { response: NextResponse.json({ error: "read_only" }, { status: 403, headers: NO_STORE }) };
    if (mode() === "read-only") return { response: NextResponse.json({ error: "read_only" }, { status: 503, headers: NO_STORE }) };
  }
  return { user, role };
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { ...NO_STORE, ...headers } });
