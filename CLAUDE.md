# Izazovi avanturu: prodavnica putnih blueprintova

## Proizvod
YouTube kanal „Izazovi avanturu" snima igrano-dokumentarne emisije o putovanjima po Srbiji, regionu i svetu.
Prodajemo **blueprint putovanja**: rute, snimke, objašnjenja i budžet, tako da gledalac sam prođe isto putovanje i do 10 puta jeftinije nego preko agencije.

Aplikacija je web (responzivna + PWA). Deluje kao nativna na telefonu i desktopu, bez App/Play Store-a.

## Glavno pravilo toka
1. Posetilac **odmah** vidi putovanja (bez registracije): na telefonu kao spisak na skrol, od tableta u coverflow vrtešci (vidi `docs/art-direction.md`).
2. Otvara putovanje, čita i vidi cenu.
3. **Tek kad klikne „Kupi"** traži se registracija/prijava, pa plaćanje.
4. Posle uplate se upisuje `access_grants` (ključ za buduću platformu sa materijalima).

Nikad ne traži login pre nego što korisnik odluči da kupi.

## Uloge
- **Art direktor je vlasnik projekta (korisnik).** Pre velikih vizuelnih odluka koje nisu opisane u `docs/art-direction.md`, ponudi 1–2 varijante sa snimcima ekrana umesto da sam odlučiš.
- **Frontend agent** (`.claude/agents/frontend.md`): `src/app/**` (osim `src/app/api/**`), `src/components/**`, stilovi, PWA.
- **Backend agent** (`.claude/agents/backend.md`): `src/app/api/**`, `src/lib/**`, `src/types/**`, `supabase/**`, `load-test/**`.
- Ugovor između njih: `docs/api-contract.md` + `src/types/`. Menja ga backend, a frontend ga samo čita.

## Stek
Next.js 15 (App Router, TypeScript), Tailwind v4, Framer Motion, Supabase (Postgres, auth, storage), Lemon Squeezy za plaćanje (iza interfejsa `PaymentProvider`, a lokalno radi `mock`). Hosting: Vercel.

## Jezik
Interfejs je na srpskom (latinica). Tekstovi su u `src/i18n/sr.ts`, da kasnije lako dodamo engleski.

## Performanse (akcije do 1000+ istovremenih posetilaca)
- Početna i `/trip/[slug]` su statičke (SSG/ISR, `revalidate`), ne čitaju bazu po zahtevu.
- Baza se poziva samo za auth, checkout, webhook i `/account`.
- Webhook je idempotentan (unique `provider_order_id`).

## Komande
- `npm run dev`: lokalni server (radi bez Supabase ključeva: koristi seed podatke iz `src/lib/db/seed-data.ts` i mock plaćanje)
- `npm run lint`, `npx tsc --noEmit`, `npm test` (vitest)
- `node scripts/screenshots.mjs`: snimci ekrana u `screenshots/` (mobilni 390×844, desktop 1440×900)

## Env promenljive (`.env.local`, nikad u git)
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
`PAYMENT_PROVIDER` (`mock` | `lemonsqueezy`), `LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID`, `LEMONSQUEEZY_VARIANT_ID`, `LEMONSQUEEZY_WEBHOOK_SECRET`, `NEXT_PUBLIC_SITE_URL`, `DEMO_MODE`, `DEMO_SECRET` (demo režim: uključen kad nema Supabase-a), `PARTNER_EMAILS`, `MERCH_SECRET` (merch, vidi `docs/merch.md`).
