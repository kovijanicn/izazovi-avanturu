# Backlog: osnova svega (noćni krug, 4–5. 12. 2026)

Cilj: postaviti kompletnu osnovu frontend-a i backend-a, tako da se tokom nedelje menja samo estetika i sadržaj.
Sve mora da radi **bez naloga** (demo režim), a kad art direktor ubaci ključeve (Supabase, Lemon Squeezy, Resend), da proradi bez novog koda.
Posle svake stavke: lint + tsc + test, commit, `git -c push.negotiate=true push origin main`.

Odluke iz istraživanja (`docs/research/inspiracija.pdf`, `docs/design/stilovi.pdf`):
- Kupovina **bez naloga pre plaćanja**: samo email → plaćanje → pristup stiže mejlom (magic link).
- Stranica putovanja: YouTube epizoda gore, poređenje sa agencijom kao glavno sidro, „Šta dobijaš" sa ikonama, otključan 1. dan kao uzorak, garancija pored dugmeta.
- Materijali posle kupovine: kartice dan po dan (stories stil), mapa + „Otvori u Google Maps", video, budžet, spisak za pakovanje, PDF za offline.
- Bez pretplata, marketplace-a, sopstvenog sistema ocena, lažnih brojki.

## Backend
- [x] B1. **Kupovina samo sa emailom.** `POST /api/checkout { slug, email? }`: ako korisnik nije prijavljen, email je obavezan; nalog se pravi tiho (Supabase admin `generateLink`/`inviteUserByEmail`, u demo režimu potpisani kolačić). Posle uplate pristup preko magic linka iz mejla. Ugovor prvo.
- [x] B2. **Mejlovi.** `EmailProvider` interfejs (`resend.ts` + `mock.ts`). Mock čuva poslednje mejlove i prikazuje ih na `/api/dev/outbox` (samo demo). Šabloni (HTML, srpski, izgled stila B, svetla podloga): potvrda kupovine sa linkom za pristup, magic link za prijavu, povraćaj novca. Env: `RESEND_API_KEY`, `EMAIL_FROM`.
- [x] B3. **Model materijala.** Tabele `trip_days` (dan, naslov, ruta od–do, prevoz, opis md, troškovi), `trip_places` (naziv, tip, lat/lng, google_maps_url, dan), `trip_videos` (naslov, youtube/vimeo id, trajanje, poglavlja), `trip_budget_items`, `trip_packing_items`, `trips.preview_day` (koji dan je besplatan), `trips.maps_url`, `trips.pdf_path`. RLS: čitanje samo uz `access_grants`, osim uzorka. Seed: puni materijali za `rosa-khutor` i `stara-planina` (izmišljeni, ali uverljivi; označeni kao primer).
- [x] B4. **API materijala.** `GET /api/materials/[slug]` (401/403 bez pristupa), `GET /api/materials/[slug]/preview` (javno: samo besplatni dan + broj tačaka/dana/videa). Funkcije za server komponente u `@/lib/db/materials`. Tipovi u `src/types`.
- [x] B5. **Admin.** `ADMIN_EMAILS` env. API za CRUD putovanja i materijala (`/api/admin/**`) + `revalidatePath` za početnu i putovanje. U demo režimu admin radi nad seed podacima u memoriji ili je samo za čitanje, uz jasnu poruku.
- [x] B6. **Popusti.** Kod za popust (`?code=` i polje u kupovini): Lemon Squeezy discount kodovi; u mock-u tabela kodova u seed-u (npr. `PRVIH100` −20%). Cena se uvek računa na serveru.
- [x] B7. **Zaštita.** Ograničenje broja zahteva za checkout, dev-login, magic link (memorija sada, Upstash kasnije preko env-a). Validacija svih ulaza, bezbedni zaglavlja (CSP osnovni, `X-Frame-Options`, `Referrer-Policy`) u `next.config.ts` ili middleware-u.
- [x] B8. **SEO.** `src/app/sitemap.ts`, `src/app/robots.ts`, metadata helper (`@/lib/seo`), JSON-LD `Product` za stranicu putovanja.
- [ ] B9. **Migracije i seed** usklađeni sa svim gore; `supabase/README.md` kako se pokreću.
- [ ] B10. **Vodič za naloge** `docs/setup-nalozi.md` na srpskom, korak po korak: Supabase (projekat, ključevi, migracije, Auth email + Google, redirect URL-ovi), Lemon Squeezy (prodavnica, proizvod/varijanta, webhook, ključevi), Resend (domen, DNS), Vercel env promenljive, domen. Šta tačno uneti gde.
- [ ] B11. Testovi za sve nove delove; `load-test/sale.js` proširiti na novi checkout.

## Frontend (posle stila B + teme)
- [x] F1. **Kupovina samo sa emailom** u sheet-u: stavka, cena, polje za email, kod za popust (sklopljen link „Imaš kod?"), jedno dugme, garancija u jednoj rečenici, „Demo" oznaka. Uklanja korak prijave pre plaćanja.
- [ ] F2. **Stranica putovanja po istraživanju:** YouTube epizoda gore (lazy), poređenje agencija/sam kao glavni blok (dve trake), „Šta dobijaš" sa ikonama i brojevima iz preview API-ja, **1. dan otključan** kao kartica, zamućen pregled mape sa brojem tačaka, garancija, FAQ.
- [ ] F3. **Platforma materijala** `/moja-putovanja/[slug]` (zaštićeno): kartice dan po dan u stories stilu (prevlačenje, trake napretka), mapa rute (SVG/Leaflet bez ključa ili statična + „Otvori u Google Maps"), video lekcije sa poglavljima, tabela budžeta, spisak za pakovanje sa štikliranjem (localStorage), PDF dugme. Prazna/učitavanje/greška stanja.
- [ ] F4. **Nalog** `/account` → lista kupljenih sa dugmetom „Otvori" ka F3; prijava preko magic linka (`/login`).
- [ ] F5. **Pravne stranice:** `/uslovi`, `/privatnost`, `/povracaj` (šabloni na srpskom sa jasno označenim mestima za pravnu proveru), futer sa linkovima i kontaktom.
- [ ] F6. **Stanja:** `error.tsx`, `global-error.tsx`, `loading.tsx` (skeleton istog oblika), 404 u stilu B, toast sistem.
- [ ] F7. **Deljenje:** OG slike preko `next/og` za početnu i svako putovanje (stil B), favicon/PWA ikone/splash usklađeni.
- [ ] F8. **Admin UI** `/admin` (samo `ADMIN_EMAILS`): lista putovanja, forma za izmenu, materijali po danima, pregled. Jednostavno, isti dizajn sistem.
- [ ] F9. **Analitika bez kolačića:** `@vercel/analytics` + događaji (otvoren trip, klik „Kupi", uplata). Bez cookie banera.
- [ ] F10. Snimci ekrana svih novih ekrana u obe teme; checklist iz `docs/design/pravila.md`.

## Ostaje za art direktora (ne blokira)
Prave fotografije i tekstovi, logo, cene agencija i vaši budžeti, linkovi epizoda, komentari gledalaca, garancija 14 ili 30 dana, otvaranje naloga (Supabase, Lemon Squeezy, Resend) po `docs/setup-nalozi.md`.
