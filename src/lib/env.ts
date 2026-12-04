import { z } from "zod";

// Sve promenljive su opcione: aplikacija radi i bez ključeva (seed podaci + mock plaćanje).
const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const optionalString = z.preprocess(emptyToUndefined, z.string().optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.url().optional());

const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalString,
  SUPABASE_SERVICE_ROLE_KEY: optionalString,
  PAYMENT_PROVIDER: z.preprocess(emptyToUndefined, z.enum(["mock", "lemonsqueezy"]).default("mock")),
  LEMONSQUEEZY_API_KEY: optionalString,
  LEMONSQUEEZY_STORE_ID: optionalString,
  LEMONSQUEEZY_WEBHOOK_SECRET: optionalString,
  /** Lemon Squeezy varijanta „Blueprint putovanja"; cena i naziv se prosleđuju po putovanju. */
  LEMONSQUEEZY_VARIANT_ID: optionalString,
  /** Javni URL sajta (za redirect posle plaćanja). Bez njega koristi se origin zahteva. */
  NEXT_PUBLIC_SITE_URL: optionalUrl,
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

export type Env = z.infer<typeof schema>;

// NEXT_PUBLIC_* moraju biti navedeni eksplicitno da bi ih Next ugradio u klijentski bundle.
export const env: Env = schema.parse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  PAYMENT_PROVIDER: process.env.PAYMENT_PROVIDER,
  LEMONSQUEEZY_API_KEY: process.env.LEMONSQUEEZY_API_KEY,
  LEMONSQUEEZY_STORE_ID: process.env.LEMONSQUEEZY_STORE_ID,
  LEMONSQUEEZY_WEBHOOK_SECRET: process.env.LEMONSQUEEZY_WEBHOOK_SECRET,
  LEMONSQUEEZY_VARIANT_ID: process.env.LEMONSQUEEZY_VARIANT_ID,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NODE_ENV: process.env.NODE_ENV,
});

/** Supabase je podešen (URL + anon ključ). */
export const hasSupabase = Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** Server može da piše u bazu (service role). */
export const hasSupabaseAdmin = hasSupabase && Boolean(env.SUPABASE_SERVICE_ROLE_KEY);

/** Demo prijava preko kolačića: samo bez Supabase-a i van produkcije. */
export const demoAuthEnabled = !hasSupabase && env.NODE_ENV !== "production";

/** Bazni URL sajta: NEXT_PUBLIC_SITE_URL ili origin trenutnog zahteva. Bez završne kose crte. */
export function siteUrl(requestOrigin?: string): string {
  return (env.NEXT_PUBLIC_SITE_URL ?? requestOrigin ?? "http://localhost:3000").replace(/\/+$/, "");
}
