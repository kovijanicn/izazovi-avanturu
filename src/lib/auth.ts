import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { demoAuthEnabled, hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export interface CurrentUser {
  id: string;
  email: string;
}

/** Kolačić za lokalnu demo prijavu (bez Supabase-a, van produkcije). Sadrži email. */
export const DEMO_COOKIE = "ia_demo_user";

export const emailSchema = z.email().max(254).transform((e) => e.trim().toLowerCase());

/** Stabilan UUID-oblik id za demo korisnika, izveden iz email-a. */
export function demoUserId(email: string): string {
  const h = createHash("sha256").update(`ia-demo:${email}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** Trenutno prijavljen korisnik: Supabase sesija ili demo kolačić. `null` ako nije prijavljen. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (hasSupabase) {
    const supabase = await createClient();
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return { id: data.user.id, email: data.user.email ?? "" };
  }

  if (!demoAuthEnabled) return null;
  const raw = (await cookies()).get(DEMO_COOKIE)?.value;
  if (!raw) return null;
  const parsed = emailSchema.safeParse(decodeURIComponent(raw));
  if (!parsed.success) return null;
  return { id: demoUserId(parsed.data), email: parsed.data };
}

/** Dozvoljava samo relativne putanje unutar sajta (sprečava open redirect). */
export function sanitizeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(next)) return fallback;
  try {
    const url = new URL(next, "http://local.invalid");
    if (url.origin !== "http://local.invalid") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
