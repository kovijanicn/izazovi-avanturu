import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { env, hasSupabase, hasSupabaseAdmin } from "@/lib/env";

/** Supabase klijent vezan za sesiju korisnika (kolačići). `null` bez Supabase-a. */
export async function createClient(): Promise<SupabaseClient | null> {
  if (!hasSupabase) return null;
  const cookieStore = await cookies();
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Poziv iz server komponente: kolačići su read-only, middleware osvežava sesiju.
        }
      },
    },
  });
}

/** Javni (anon) klijent bez kolačića: za čitanje kataloga u build/ISR vremenu. */
export function createPublicClient(): SupabaseClient | null {
  if (!hasSupabase) return null;
  return createSupabaseClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

let adminClient: SupabaseClient | null = null;

/** Service role klijent (zaobilazi RLS). Samo na serveru: webhook, upis kupovina. */
export function createAdminClient(): SupabaseClient | null {
  if (!hasSupabaseAdmin) return null;
  adminClient ??= createSupabaseClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return adminClient;
}
