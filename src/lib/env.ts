import { z } from "zod";

// Sve promenljive su opcione: aplikacija radi i bez ključeva (seed podaci + mock plaćanje).
const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const optionalString = z.preprocess(emptyToUndefined, z.string().optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.url().optional());
const optionalInt = z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional());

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
  /** "1" = demo režim, "0" = isključen. Bez Supabase-a je demo podrazumevano uključen. */
  DEMO_MODE: z.preprocess(emptyToUndefined, z.enum(["0", "1"]).optional()),
  /** Ključ za potpisivanje demo kolačića. */
  DEMO_SECRET: optionalString,
  /** Test nalog (`/api/dev/test-login`, samo demo režim). Bez njih u demo režimu: `test` / `test`. */
  TEST_LOGIN_USER: optionalString,
  TEST_LOGIN_PASSWORD: optionalString,
  /** Zarezom odvojeni emailovi administratora (`/api/admin/**`). */
  ADMIN_EMAILS: optionalString,
  /** Opciono: Upstash Redis REST za deljeno ograničenje broja zahteva (bez njih: memorija). */
  UPSTASH_REDIS_REST_URL: optionalUrl,
  UPSTASH_REDIS_REST_TOKEN: optionalString,
  /** "1" isključuje ograničenje broja zahteva (samo za load test na staging-u). */
  RATE_LIMIT_DISABLED: z.preprocess(emptyToUndefined, z.enum(["0", "1"]).optional()),
  /** Resend API ključ; bez njega mejlovi idu u mock sanduče (`/api/dev/outbox`). */
  RESEND_API_KEY: optionalString,
  /** Pošiljalac, npr. `Izazovi avanturu <kupovina@izazoviavanturu.rs>` (domen mora biti potvrđen u Resend-u). */
  EMAIL_FROM: z.preprocess(emptyToUndefined, z.string().default("Izazovi avanturu <onboarding@resend.dev>")),
  /** Opciono: adresa na koju stižu odgovori na mejlove. */
  EMAIL_REPLY_TO: optionalString,
  // ───── zaštita sadržaja (B9) ─────
  /** HMAC ključ za otiske u tekstu, potpisane URL-ove, kolačić uređaja i heš IP adrese. */
  PROTECTION_SECRET: optionalString,
  MATERIALS_LIMIT_HOUR: optionalInt,
  MATERIALS_LIMIT_DAYS_PER_MIN: optionalInt,
  MATERIALS_LIMIT_DAILY: optionalInt,
  SHARING_MAX_COUNTRIES: optionalInt,
  SHARING_MAX_IPS: optionalInt,
  MAX_DEVICES: optionalInt,
  REFUND_GUARANTEE_DAYS: optionalInt,
  /** Bunny Stream: id biblioteke i „Token authentication key" (potpisani embed linkovi). */
  BUNNY_STREAM_LIBRARY_ID: optionalString,
  BUNNY_STREAM_TOKEN_KEY: optionalString,
  /** "1" = Vercel BotID na prijavi, checkout-u i materijalima (radi samo na Vercel-u). */
  NEXT_PUBLIC_BOTID_ENABLED: z.preprocess(emptyToUndefined, z.enum(["0", "1"]).optional()),
  // ───── merch (docs/merch.md) ─────
  /** Zarezom odvojeni emailovi partnerske firme (konzola `/partner`). */
  PARTNER_EMAILS: optionalString,
  /** HMAC ključ za token statusa porudžbine; bez njega se izvodi iz PROTECTION_SECRET / service role / demo ključa. */
  MERCH_SECRET: optionalString,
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
  DEMO_MODE: process.env.DEMO_MODE,
  DEMO_SECRET: process.env.DEMO_SECRET,
  TEST_LOGIN_USER: process.env.TEST_LOGIN_USER,
  TEST_LOGIN_PASSWORD: process.env.TEST_LOGIN_PASSWORD,
  ADMIN_EMAILS: process.env.ADMIN_EMAILS,
  UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
  UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
  RATE_LIMIT_DISABLED: process.env.RATE_LIMIT_DISABLED,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  EMAIL_REPLY_TO: process.env.EMAIL_REPLY_TO,
  PROTECTION_SECRET: process.env.PROTECTION_SECRET,
  MATERIALS_LIMIT_HOUR: process.env.MATERIALS_LIMIT_HOUR,
  MATERIALS_LIMIT_DAYS_PER_MIN: process.env.MATERIALS_LIMIT_DAYS_PER_MIN,
  MATERIALS_LIMIT_DAILY: process.env.MATERIALS_LIMIT_DAILY,
  SHARING_MAX_COUNTRIES: process.env.SHARING_MAX_COUNTRIES,
  SHARING_MAX_IPS: process.env.SHARING_MAX_IPS,
  MAX_DEVICES: process.env.MAX_DEVICES,
  REFUND_GUARANTEE_DAYS: process.env.REFUND_GUARANTEE_DAYS,
  BUNNY_STREAM_LIBRARY_ID: process.env.BUNNY_STREAM_LIBRARY_ID,
  BUNNY_STREAM_TOKEN_KEY: process.env.BUNNY_STREAM_TOKEN_KEY,
  NEXT_PUBLIC_BOTID_ENABLED: process.env.NEXT_PUBLIC_BOTID_ENABLED,
  PARTNER_EMAILS: process.env.PARTNER_EMAILS,
  MERCH_SECRET: process.env.MERCH_SECRET,
  NODE_ENV: process.env.NODE_ENV,
});

/** Supabase je podešen (URL + anon ključ). */
export const hasSupabase = Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** Server može da piše u bazu (service role). */
export const hasSupabaseAdmin = hasSupabase && Boolean(env.SUPABASE_SERVICE_ROLE_KEY);

/**
 * Demo režim (i u produkciji, npr. Vercel preview bez ključeva): demo prijava i kupovine
 * u potpisanim kolačićima. Uključen kad Supabase nije podešen, osim ako je DEMO_MODE=0.
 * Sa Supabase-om je uvek isključen.
 */
export const isDemo = !hasSupabase && env.DEMO_MODE !== "0";

// SAMO ZA DEMO: rezervni ključ kad DEMO_SECRET nije postavljen. Javno je poznat, pa štiti
// samo od slučajno izmenjenih kolačića u demo-u. Nikad ga ne koristi za prave podatke.
const DEMO_FALLBACK_SECRET = "izazovi-avanturu-demo-only-not-a-real-secret";

/** Ključ za potpisivanje demo kolačića i mock checkout sesija. */
export const demoSecret = (): string => env.DEMO_SECRET ?? DEMO_FALLBACK_SECRET;

/**
 * Ključ za zaštitu sadržaja (otisci, potpisani URL-ovi, kolačić uređaja, heš IP-a).
 * U produkciji postavi PROTECTION_SECRET; bez njega se izvodi iz service role ključa ili demo ključa.
 */
export const protectionSecret = (): string =>
  env.PROTECTION_SECRET ?? (env.SUPABASE_SERVICE_ROLE_KEY ? `ia-protect:${env.SUPABASE_SERVICE_ROLE_KEY}` : `ia-protect:${demoSecret()}`);

/** Ključ za tokene statusa merch porudžbina (link iz mejla, bez naloga). */
export const merchSecret = (): string => env.MERCH_SECRET ?? `ia-merch:${protectionSecret()}`;

/** Bazni URL sajta: NEXT_PUBLIC_SITE_URL ili origin trenutnog zahteva. Bez završne kose crte. */
export function siteUrl(requestOrigin?: string): string {
  return (env.NEXT_PUBLIC_SITE_URL ?? requestOrigin ?? "http://localhost:3000").replace(/\/+$/, "");
}
