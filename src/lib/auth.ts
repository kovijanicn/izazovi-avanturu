import { cookies } from "next/headers";
import { decodeDemoUser, DEMO_USER_COOKIE, demoUserId } from "@/lib/demo";
import { hasSupabase, isDemo } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export interface CurrentUser {
  id: string;
  email: string;
}

/** Trenutno prijavljen korisnik: Supabase sesija ili potpisan demo kolačić. `null` ako nije prijavljen. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (hasSupabase) {
    const supabase = await createClient();
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return { id: data.user.id, email: data.user.email ?? "" };
  }

  if (!isDemo) return null;
  const email = decodeDemoUser((await cookies()).get(DEMO_USER_COOKIE)?.value);
  return email ? { id: demoUserId(email), email } : null;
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
