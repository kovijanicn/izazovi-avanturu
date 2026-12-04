"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { env, hasSupabase } from "@/lib/env";

let browserClient: SupabaseClient | null = null;

/** Supabase klijent za browser. Vraća `null` kad Supabase nije podešen (lokalni demo). */
export function createClient(): SupabaseClient | null {
  if (!hasSupabase) return null;
  browserClient ??= createBrowserClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  return browserClient;
}
