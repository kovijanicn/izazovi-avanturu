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
```

## Funkcije za server komponente (`@/lib/db/trips`)
- `getPublishedTrips(): Promise<Trip[]>`, sortirano po `sortOrder`
- `getTripBySlug(slug): Promise<Trip | null>`
- `getEffectivePrice(trip, now?): EffectivePrice` (iz `@/lib/pricing`)

Bez Supabase ključeva vraćaju podatke iz `src/lib/db/seed-data.ts`.

## HTTP rute
| Metod | Ruta | Auth | Opis |
|---|---|---|---|
| GET | `/api/trips` | ne | `Trip[]` |
| GET | `/api/trips/[slug]` | ne | `Trip` ili 404 |
| GET | `/api/me` | opciono | `{ user: { id, email } \| null, purchases: Purchase[] }` |
| POST | `/api/checkout` | **da** | body `{ slug }` → `{ checkoutUrl }`. 401 ako nije prijavljen. |
| POST | `/api/webhooks/payment` | potpis | Lemon Squeezy `order_created` / `order_refunded` |
| GET | `/api/mock-checkout/complete?session=...` | – | samo kad je `PAYMENT_PROVIDER=mock`: označi kupovinu plaćenom i preusmeri na `/account?success=1` |

## Auth
- Supabase Auth: email magic link + Google. Klijent: `createBrowserClient` iz `@/lib/supabase/client`.
- Callback ruta: `/auth/callback?next=/checkout/[slug]`.
- **Bez Supabase ključeva** (lokalni demo): `/api/dev-login` (POST `{ email }`) postavlja demo kolačić, da bi ceo tok mogao da se klikne lokalno. Dostupno samo kad `NODE_ENV !== "production"`.

## Zahtevi frontend-a
_(frontend ovde dopisuje šta mu treba)_
