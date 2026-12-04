# API ugovor (frontend ↔ backend)

Vlasnik: **backend agent**. Frontend samo čita. Tipovi žive u `src/types/index.ts`.

## Tipovi
```ts
type Currency = "EUR";

interface TripStat {               // jedan „pill" ispod vrteške
  icon: "distance" | "altitude" | "temperature" | "budget" | "days" | "countries" | "snow";
  value: string;                   // već formatirano, npr. "1.240 km"
  label: string;                   // za aria-label, npr. "Ukupna kilometraža"
}

interface Trip {
  id: string;
  slug: string;
  title: string;                   // „Rosa khutor"
  region: string;                  // „Krasnodar"
  country: string;                 // „Rusija" (naslov iznad vrteške)
  dateLabel: string;               // „12 dana · 3 zemlje" ili „22.03–25.03"
  coverImage: string;              // URL (lokalno /images/... ili Supabase storage)
  gallery: string[];
  summary: string;                 // 1–2 rečenice
  descriptionMd: string;           // markdown
  includes: string[];              // „Šta dobijaš"
  agencyPriceCents: number;        // procena cene kod agencije (za poređenje)
  diyBudgetCents: number;          // procena troška samostalno
  priceCents: number;              // regularna cena blueprinta
  salePriceCents: number | null;
  saleEndsAt: string | null;       // ISO
  currency: Currency;
  stats: TripStat[];               // 3–4 komada
  youtubeUrl: string | null;
  sortOrder: number;
}

interface EffectivePrice { cents: number; originalCents: number | null; onSale: boolean; currency: Currency }

interface Purchase { id: string; tripId: string; status: "pending" | "paid" | "refunded"; createdAt: string }

interface MeResponse { user: { id: string; email: string } | null; purchases: Purchase[]; demo: boolean }
```

## Funkcije za server komponente (`@/lib/db/trips`)
- `getPublishedTrips(): Promise<Trip[]>`, sortirano po `sortOrder`
- `getTripBySlug(slug): Promise<Trip | null>`
- `getEffectivePrice(trip, now?): EffectivePrice` (iz `@/lib/pricing`)
- `formatPrice(cents, currency = "EUR"): string` (iz `@/lib/pricing`), sr-RS format: `"2.400 €"`, `"29,50 €"`
- `savingsFactor(trip): number` (iz `@/lib/pricing`): koliko puta je DIY jeftinije od agencije, npr. `5`
- `getCurrentUser(): Promise<{ id, email } | null>` (iz `@/lib/auth`, samo server): Supabase sesija ili demo kolačić

Statičke stranice treba da koriste `export const revalidate = 300` (ISR).
Slike seed putovanja: `/images/trips/<slug>/cover.jpg` (1200×1600) i `gallery-1..3.jpg` (1600×1000), placeholder-i iz `scripts/generate-placeholders.mjs`.

Bez Supabase ključeva vraćaju podatke iz `src/lib/db/seed-data.ts`.

## HTTP rute
| Metod | Ruta | Auth | Opis |
|---|---|---|---|
| GET | `/api/trips` | ne | `Trip[]` |
| GET | `/api/trips/[slug]` | ne | `Trip` ili 404 |
| GET | `/api/me` | opciono | `MeResponse`: `{ user: { id, email } \| null, purchases: Purchase[], demo: boolean }`. `demo: true` → prikaži malu „Demo" oznaku. |
| POST | `/api/checkout` | **da** | body `{ slug }` → `{ checkoutUrl }` (apsolutni URL, uradi `window.location.href = checkoutUrl`). 401 `unauthorized` ako nije prijavljen, 400 `invalid_body`, 404 `not_found`, 409 `already_owned` ako već ima pristup, 502 `checkout_failed`. |
| POST | `/api/webhooks/payment` | potpis | Lemon Squeezy `order_created` / `order_refunded` (`X-Signature` HMAC). 401 za loš potpis. Idempotentno. |
| GET | `/api/mock-checkout/complete?session=...` | demo/Supabase sesija | samo kad je `PAYMENT_PROVIDER=mock` (u produkciji samo u demo režimu): označi kupovinu plaćenom i preusmeri (303) na `/account?success=1&trip=<slug>`. Greška → `/account?error=invalid_session\|unauthorized\|not_found`. |
| POST | `/api/dev-login` | – | body `{ email }` → `{ user: { id, email } }` + kolačić `ia_demo_user`. Radi samo u demo režimu (i u produkciji); inače 404. |
| POST | `/api/dev-logout` | – | briše demo kolačić korisnika → `{ ok: true }`. Samo u demo režimu. |
| GET | `/auth/callback?code=...&next=/putanja` | – | Supabase razmena koda za sesiju; `next` mora biti relativna putanja (inače `/`). Greška → `/login?error=auth&next=...` |

Greške imaju oblik `{ error: string }` (tip `ApiError`).
Posle uspešne uplate Lemon Squeezy vraća na `/account?success=1&trip=<slug>`.

## Auth
- Supabase Auth: email magic link + Google. Klijent: `createBrowserClient` iz `@/lib/supabase/client`.
- Callback ruta: `/auth/callback?next=/checkout/[slug]`.
- **Demo režim** (bez Supabase ključeva, i lokalno i na Vercel preview-u u produkciji): `/api/dev-login` (POST `{ email }`) postavlja HMAC-potpisan httpOnly kolačić `ia_demo_user`, da bi ceo tok mogao da se klikne bez naloga. Kupovine se čuvaju u potpisanom httpOnly kolačiću `ia_demo_purchases` (rade preko više serverless instanci; vezane su za browser). Plaćanje je `mock`.
- Demo režim je uključen kad Supabase nije podešen, osim ako je `DEMO_MODE=0`. Sa Supabase-om je uvek isključen.

## Env promenljive
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
`PAYMENT_PROVIDER` (`mock` | `lemonsqueezy`, podrazumevano `mock`), `LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID`, `LEMONSQUEEZY_VARIANT_ID`, `LEMONSQUEEZY_WEBHOOK_SECRET`, `NEXT_PUBLIC_SITE_URL`,
`DEMO_MODE` (`1` | `0`; bez Supabase-a podrazumevano uključen), `DEMO_SECRET` (ključ za potpis demo kolačića; bez njega se koristi javno poznat demo ključ).

## Tok kupovine (frontend)
1. Klik „Kupi" → `POST /api/checkout { slug }`.
2. `401` → pošalji na `/login?next=/checkout/<slug>` (Supabase: magic link sa `emailRedirectTo = <site>/auth/callback?next=/checkout/<slug>`; bez Supabase-a: `POST /api/dev-login`). Posle prijave ponovi korak 1.
3. `200` → `window.location.href = checkoutUrl`.
4. `/account` čita `GET /api/me` (ili `getCurrentUser()` na serveru) i prikazuje kupovine; `?success=1` prikazuje potvrdu.

## Zahtevi frontend-a
_(frontend ovde dopisuje šta mu treba)_
