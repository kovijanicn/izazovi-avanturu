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

### Materijali (B3, posle kupovine)
Puni tipovi su u `src/types/index.ts`: `TripMaterials`, `TripMaterialsPreview`, `TripDay`, `TripPlace`, `TripVideo` (+ `VideoChapter`), `TripBudgetItem`, `TripPackingItem`, `MaterialsCounts`, `MapBounds`, i enumi `TransportMode`, `PlaceKind`, `BudgetCategory`, `PackingCategory`.
- Svi iznosi su EUR centi **po osobi**; prikaz preko `formatPrice`.
- `TripMaterials.isExample === true` → prikaži malu oznaku „Primer sadržaja" (seed za `rosa-khutor` i `stara-planina` je izmišljen).
- `TripVideo.provider`: `youtube` | `vimeo` | `bunny`; `videoId` je YouTube id, Bunny GUID ili Vimeo id (`id:hash` za privatni); seed id-jevi (`primer000xx`) ne postoje na YouTube-u, pa prikaži placeholder kad je `isExample`.
- `TripPlace.googleMapsUrl` otvara tačku u Google Maps; `TripMaterials.mapsUrl` celu rutu.
- `TripDay.descriptionMd` je markdown (isti renderer kao `Trip.descriptionMd`).
- Tabele: `trip_days`, `trip_places`, `trip_videos`, `trip_budget_items`, `trip_packing_items`, kolone `trips.preview_day`, `maps_url`, `pdf_path`, `materials_example` (migracija `0003_materials.sql`). RLS: čitanje samo uz aktivan `access_grants`, osim besplatnog dana i njegovih tačaka.

## Funkcije za server komponente (`@/lib/db/trips`)
- `getPublishedTrips(): Promise<Trip[]>`, sortirano po `sortOrder`
- `getTripBySlug(slug): Promise<Trip | null>`
- `getEffectivePrice(trip, now?): EffectivePrice` (iz `@/lib/pricing`)
- `formatPrice(cents, currency = "EUR"): string` (iz `@/lib/pricing`), sr-RS format: `"2.400 €"`, `"29,50 €"`
- `savingsFactor(trip): number` (iz `@/lib/pricing`): koliko puta je DIY jeftinije od agencije, npr. `5`
- `getCurrentUser(): Promise<{ id, email } | null>` (iz `@/lib/auth`, samo server): Supabase sesija ili demo kolačić

## Funkcije za materijale (`@/lib/db/materials`, samo server)
- `getMaterialsPreview(slug): Promise<TripMaterialsPreview | null>`: javno, za `/trip/[slug]` (ISR). `null` = nema putovanja.
- `getMaterialsForUser(slug, userId): Promise<{ status: "ok"; materials: TripMaterials } | { status: "not_found" } | { status: "forbidden" }>`: za zaštićenu stranicu `/moja-putovanja/[slug]` (posle `getCurrentUser()`; bez korisnika → redirect na `/login?next=...`).
- `getTripMaterials(slug): Promise<TripMaterials | null>`: bez provere pristupa (admin / interno). Ne koristi ga na javnim stranicama.

Statičke stranice treba da koriste `export const revalidate = 300` (ISR).
Slike seed putovanja: `/images/trips/<slug>/cover.jpg` (1200×1600) i `gallery-1..3.jpg` (1600×1000), placeholder-i iz `scripts/generate-placeholders.mjs`.

Bez Supabase ključeva vraćaju podatke iz `src/lib/db/seed-data.ts`.

## HTTP rute
| Metod | Ruta | Auth | Opis |
|---|---|---|---|
| GET | `/api/trips` | ne | `Trip[]` |
| GET | `/api/trips/[slug]` | ne | `Trip` ili 404 |
| GET | `/api/me` | opciono | `MeResponse`: `{ user: { id, email } \| null, purchases: Purchase[], demo: boolean }`. `demo: true` → prikaži malu „Demo" oznaku. |
| POST | `/api/checkout` | opciono | body `CheckoutRequest { slug, email?, code? }` → `{ checkoutUrl, guest }` (apsolutni URL, uradi `window.location.href = checkoutUrl`). **Prijavljen** korisnik: `email` se ignoriše, `guest: false`. **Neprijavljen**: `email` je obavezan; nalog se pravi tiho (Supabase admin / demo), `guest: true`, a pristup stiže mejlom. `code`: kod za popust (vidi `/api/checkout/quote`); neispravan → 400 `{ error: "invalid_code", codeStatus }`. Greške: 401 `unauthorized` (nije prijavljen i nema `email`; stari tok → login), 400 `invalid_body` / `invalid_email`, 404 `not_found`, 409 `already_owned` (za gosta se na taj email šalje novi link za pristup), 502 `checkout_failed` / `account_failed`, 429 `rate_limited`. |
| POST | `/api/checkout/quote` | ne | body `CheckoutQuoteRequest { slug, code? }` → `CheckoutQuote { slug, price, discount, totalCents, codeStatus }`. Za prikaz cene sa kodom pre plaćanja (uvek 200 za postojeće putovanje, i kad kod ne važi: tada `codeStatus` kaže zašto, a `totalCents` je cena bez koda). 404 `not_found`, 400 `invalid_body`, 429 `rate_limited`. |
| GET | `/api/materials/[slug]` | **da** | `TripMaterialsOverview` (**bez teksta dana**, vidi „Zaštita sadržaja"). 401 `unauthorized` (→ `/login?next=/moja-putovanja/<slug>`), 403 `forbidden` (nema kupljen pristup → ponudi kupovinu), 404 `not_found`, 423 `locked` (`LockedError`), 429 `rate_limited`, 403 `bot_detected`. `Cache-Control: private, no-store`. Kupljeno putovanje bez unetih materijala vraća 200 sa praznim nizovima („Materijali stižu uskoro"). **Promena (B9):** ranije je vraćao ceo `TripMaterials`; tekst dana sada stiže samo iz `/day/[n]`. |
| GET | `/api/materials/[slug]/preview` | ne | `TripMaterialsPreview`: besplatni dan (`day`, `dayPlaces`), brojevi (`counts`) i okvir mape (`bounds`). Keširano (ISR 300 s). 404 `not_found`. |
| POST | `/api/webhooks/payment` | potpis | Lemon Squeezy `order_created` / `order_refunded` (`X-Signature` HMAC). 401 za loš potpis. Idempotentno. |
| GET | `/api/mock-checkout/complete?session=...` | demo/Supabase sesija | samo kad je `PAYMENT_PROVIDER=mock` (u produkciji samo u demo režimu): označi kupovinu plaćenom i preusmeri (303) na `/account?success=1&trip=<slug>` (gost: `&check_email=1`). Gost u demo režimu se ujedno prijavljuje u tom browseru (potpisan kolačić). Greška → `/account?error=invalid_session\|unauthorized\|not_found`. |
| GET | `/auth/confirm?token_hash=...&type=magiclink&next=/putanja` | – | Link iz mejla (Supabase): `verifyOtp` → sesija → redirect na `next` (samo relativna putanja, podrazumevano `/account`). U demo režimu `?demo=<potpisan token>&next=...` postavlja demo kolačić (i kupovinu iz tokena). Istekao/neispravan link → `/login?error=link_expired&next=...`. |
| POST | `/api/auth/magic-link` | – | body `MagicLinkRequest { email, next? }` → `{ ok: true }` (uvek isto, ne otkriva da li nalog postoji). Šalje naš mejl „Prijava jednim klikom" sa linkom na `/auth/confirm?...&next=<next>` (podrazumevano `/account`). 400 `invalid_email` / `invalid_body`, 502 `email_failed` (npr. nema service role ključa → frontend može da padne nazad na `supabase.auth.signInWithOtp`), 429 `rate_limited`. |
| GET | `/api/dev/outbox` | – | **Samo demo / lokalno, bez `RESEND_API_KEY`** (inače 404). `OutboxResponse { emails: OutboxEmail[] }`, najnoviji prvi; `links` sadrži magic link da se tok klikne bez pravog mejla. `DELETE` prazni sanduče. Na Vercel-u svaka serverless instanca ima svoje sanduče. |
| GET | `/api/dev/outbox/[id]` | – | HTML jednog mejla (`latest` = poslednji). Isti uslovi kao gore. |
| GET | `/api/dev/email-preview?kind=` | – | Pregled šablona sa primer podacima: `purchase_confirmation`, `magic_link`, `already_owned`, `refund`, `account_locked`, `new_device`. Samo demo / lokalno. |
| POST | `/api/dev-login` | – | body `{ email }` → `{ user: { id, email } }` + kolačić `ia_demo_user`. Radi samo u demo režimu (i u produkciji); inače 404. 429 `rate_limited`. |
| POST | `/api/dev/test-login` | – | **Test nalog za art direktora, samo demo režim** (inače 404). body `TestLoginRequest { username, password }` → `TestLoginResponse { user: { id, email } }`. Kredencijali iz `TEST_LOGIN_USER` / `TEST_LOGIN_PASSWORD`; bez njih u demo režimu `test` / `test`. Poređenje `timingSafeEqual`. Uspeh postavlja kolačić `ia_demo_user` za `test@izazoviavanturu.test` i `ia_demo_purchases` sa **svim objavljenim putovanjima** (`paid`), pa se otvaraju materijali svih putovanja; taj email je u demo režimu i admin. 400 `invalid_body`, 401 `invalid_credentials`, 429 `rate_limited` (deli limit sa `/api/dev-login`, 10/min po IP-u). |
| POST | `/api/dev-logout` | – | briše demo kolačić korisnika → `{ ok: true }`. Samo u demo režimu. |
| GET | `/auth/callback?code=...&next=/putanja` | – | Supabase razmena koda za sesiju; `next` mora biti relativna putanja (inače `/`). Greška → `/login?error=auth&next=...` |

Greške imaju oblik `{ error: string }` (tip `ApiError`).
Posle uspešne uplate Lemon Squeezy vraća na `/account?success=1&trip=<slug>`.

## Auth
- Supabase Auth: email magic link + Google. Klijent: `createBrowserClient` iz `@/lib/supabase/client`.
- Callback ruta: `/auth/callback?next=/checkout/[slug]`.
- **Demo režim** (bez Supabase ključeva, i lokalno i na Vercel preview-u u produkciji): `/api/dev-login` (POST `{ email }`) postavlja HMAC-potpisan httpOnly kolačić `ia_demo_user`, da bi ceo tok mogao da se klikne bez naloga. Kupovine se čuvaju u potpisanom httpOnly kolačiću `ia_demo_purchases` (rade preko više serverless instanci; vezane su za browser). Plaćanje je `mock`.
- Demo režim je uključen kad Supabase nije podešen, osim ako je `DEMO_MODE=0`. Sa Supabase-om je uvek isključen.

## Popusti (B6)
- Kodovi žive u tabeli `discount_codes` (Supabase) ili u `src/lib/db/seed-discounts.ts` (demo): procenat (`percent_off`) ili iznos (`amount_off_cents`), opciono samo za jedno putovanje, period važenja i maksimalan broj korišćenja. Mala/velika slova nebitna.
- Primer kodovi u demo-u: `PRVIH100` (−20 %, svi), `STARA10` (−10 %, samo `stara-planina`), `JESEN2026` (istekao, za testiranje).
- Cena se računa na serveru: `getEffectivePrice` (akcija) pa kod. Lemon Squeezy dobija već umanjenu cenu (`custom_price`).
- Kod koji nije u našoj tabeli, a provajder je Lemon Squeezy: `codeStatus: "provider"`, prosleđuje se Lemon Squeezy-ju (`discount_code`), pa popust (ako važi) vidi tek na stranici za plaćanje. Sa mock provajderom takav kod je `invalid`.
- `codeStatus` poruke (predlog): `applied` „Kod je primenjen", `invalid` „Kod ne postoji", `expired` „Kod je istekao", `not_applicable` „Kod ne važi za ovo putovanje", `exhausted` „Kod je iskorišćen", `provider` „Popust se primenjuje na stranici za plaćanje".
- Frontend: pročitaj `?code=` sa stranice putovanja i prosledi ga u quote i checkout.

## Zaštita sadržaja (B9)
Plan i status: `docs/zastita-sadrzaja.md`. Kod: `src/lib/protection/**`, `src/lib/video/**`. Sve radi i u demo režimu (memorija servera + potpisani kolačići), a sa Supabase-om koristi tabele iz `0006_content_protection.sql`.

### Materijali dan po dan
Nijedna ruta ne vraća ceo sadržaj odjednom. Svaki poziv ispod (i otvaranje `/moja-putovanja/[slug]`) prolazi kroz **čuvara** (`guardMaterials`): zaključan nalog → 423, ograničenja po nalogu, beleženje pristupa i detekcija deljenja. Sve rute: `Cache-Control: private, no-store`, iste greške kao `GET /api/materials/[slug]` (401/403/404/423/429).

| Metod | Ruta | Opis |
|---|---|---|
| GET | `/api/materials/[slug]` | `TripMaterialsOverview`: lista dana (`TripDaySummary`, bez opisa), mesta, video lekcije bez id-ja (`TripVideoSummary`), budžet, pakovanje, `pdf: PdfStatus`, `watermark`. |
| GET | `/api/materials/[slug]/day/[n]` | `TripDayContent` za dan `n`: opis sa **nevidljivim otiskom kupca**, mesta i video tog dana, potpisan `photoUrl` (1 h), `watermark`. 404 za nepostojeći dan. Broji se u „dane na minut" i u otvorene dane kupovine (pravilo za povraćaj). |
| GET | `/api/materials/[slug]/video/[id]?start=` | `VideoEmbed`: link za `<iframe>`. Bunny: potpisan token, ističe za 1 h; Vimeo: privatni hash; YouTube: običan embed (samo besplatno/primeri). |
| POST | `/api/materials/[slug]/pdf` | `PdfDownloadLink`: jednokratan link (10 min) za PDF po kupcu. 409 `download_limit` posle 5 preuzimanja po kupovini, 404 kad putovanje nema dana. |
| GET | `/api/downloads/pdf/[token]` | Sam PDF (`application/pdf`, `attachment`). Generiše se u trenutku preuzimanja: naslov, dani, budžet, pakovanje; email kupca i broj porudžbine u podnožju svake strane i u metapodacima. Traži istog prijavljenog korisnika. 410 `token_expired` (istekao/iskorišćen), 409 `download_limit`. |
| GET | `/api/assets/[...path]?exp=&sig=` | Demo i lokalne slike: HMAC-potpisan proxy (ističe za 1 h). Sa Supabase-om privatni fajlovi iz bucket-a `materials` idu preko Supabase potpisanih URL-ova (`signAssetUrl`). 403 za loš/istekao potpis. |

**Za frontend:**
- `/moja-putovanja/[slug]` dobija `TripMaterialsOverview` sa servera (`getMaterialsOverviewForUser`) i učitava svaki dan tek kad se otvori (`/day/n`, keš u memoriji stranice, bez unapred učitavanja).
- `watermark` se prikazuje tiho (t6, `--ink-2`, bez akcenta) na dnu svake kartice dana, ispod mape/budžeta/pakovanja i kao plutajući poluprovidan sloj preko videa. Uvek sa servera, nikad iz klijenta.
- Odgovor 423 → ekran „Pristup je privremeno zaključan" sa dugmetom „Pošalji link ponovo" (`POST /api/account/unlock`).
- PDF dugme: stanja `idle` → `preparing` (`POST .../pdf`) → preuzimanje (`window.location.href = url`) → prikaz `downloadsLeft`; 409 → „Iskorišćena su sva preuzimanja". Ispod dugmeta napomena da posle preuzimanja PDF-a garancija povraćaja ne važi.

### Ograničenja po nalogu (materijali)
| Pravilo | Podrazumevano | Env |
|---|---|---|
| svi zahtevi za materijale | 300 / sat | `MATERIALS_LIMIT_HOUR` |
| učitavanja dana | 20 / min | `MATERIALS_LIMIT_DAYS_PER_MIN` |
| dnevni limit | 1000 / 24 h | `MATERIALS_LIMIT_DAILY` |
| detekcija deljenja | > 3 države ili > 10 IP adresa u 24 h | `SHARING_MAX_COUNTRIES`, `SHARING_MAX_IPS` |

Prekoračenje (ili deljenje) → **privremeno zaključavanje** (`account_locks`, 24 h ili do otključavanja) + mejl `account_locked` sa linkom `/api/account/unlock?token=...`. Deljenje se još i označava u adminu (`flagged`). Posle otključavanja brojači počinju ispočetka. Pristup se beleži sa heširanom IP adresom (HMAC, bez sirove IP), zemljom iz `x-vercel-ip-country` (kad postoji) i user agentom (`material_access_log`, demo: memorija).

### Nalog: uređaji i otključavanje
Najviše **3 aktivna uređaja** po nalogu. Uređaj je potpisan httpOnly kolačić `ia_device` (id uređaja + korisnik). Prijava (magic link, Google, demo/test prijava, gost posle mock plaćanja) registruje uređaj; četvrti uređaj odjavljuje onaj koji je najduže neaktivan i šalje mejl `new_device`. Odjavljen uređaj: `getCurrentUser()` vraća `null` (→ ponovna prijava).

| Metod | Ruta | Opis |
|---|---|---|
| GET | `/api/account/devices` | `DevicesResponse` (401 bez prijave). Poziv registruje i trenutni uređaj ako ga nema (stare sesije). |
| DELETE | `/api/account/devices/[id]` | Odjavljuje jedan uređaj → `{ ok: true }`. 404 `not_found`. |
| POST | `/api/account/devices/logout-all` | Odjavljuje sve uređaje, i ovaj (briše kolačiće) → `{ ok: true }`. Frontend posle toga vodi na `/login`. |
| GET | `/api/account/unlock?token=` | Link iz mejla: otključava nalog → 303 na `/account?unlocked=1` (neispravan/istekao → `/account?unlock_error=1`). |
| POST | `/api/account/unlock` | Prijavljen i zaključan: šalje novi link → `{ ok: true, emailHint }`. 429 `rate_limited` (3 / 10 min). |

### Povraćaj (pravilo protiv zloupotrebe garancije)
`RefundEligibility` (`@/lib/protection/refund`): povraćaj važi samo ako je kupovina `paid`, unutar garancije (`REFUND_GUARANTEE_DAYS`, podrazumevano 14), **PDF nije preuzet** i otvoreno je **najviše 2 dana** materijala. Beleži se automatski (`purchases.days_opened`, `pdf_downloads`). Webhook `order_refunded` upisuje `refund_eligible_at_refund` (provajder je već vratio novac, samo beležimo).

### Admin: zaštita
| Metod | Ruta | Opis |
|---|---|---|
| GET | `/api/admin/purchases` | `AdminPurchase[]` sa `refund` i `flagged`. Demo: kupovine koje je server video (memorija) + kolačić trenutnog browsera. |
| POST | `/api/admin/purchases/[id]/refund` | body `{ force?: boolean }` → `AdminPurchase`. 409 `not_eligible` (+ `refund`) ako pravilo ne dozvoljava, osim uz `force: true`. Lemon Squeezy: zove API za povraćaj; mock/demo: samo upis. 502 `refund_failed`. |
| GET | `/api/admin/locks` | `AdminLock[]` (aktivna i skorašnja zaključavanja). |
| POST | `/api/admin/locks/[id]/unlock` | Ručno otključavanje → `{ ok: true }`. |
| POST | `/api/admin/fingerprint` | body `{ text }` (zalepljen procureli tekst, do 200 KB) → `FingerprintResult`: pronađeni nevidljivi otisci i kupac kome pripadaju. |

### Zaštita od botova (Vercel BotID)
Uključuje se sa `NEXT_PUBLIC_BOTID_ENABLED=1` (samo na Vercel-u; lokalno BotID uvek kaže „čovek"). Štiti `POST /api/auth/magic-link`, `POST /api/checkout`, `POST /api/dev/test-login`, `POST /api/dev-login` i `GET /api/materials/*`. Bot → 403 `bot_detected`. Klijent: `src/instrumentation-client.ts` (`initBotId`).

### Nove env promenljive
`PROTECTION_SECRET` (HMAC za otiske, potpisane URL-ove, kolačić uređaja, heš IP adrese; **obavezno u produkciji**, bez njega se izvodi iz `SUPABASE_SERVICE_ROLE_KEY`/`DEMO_SECRET`), `MATERIALS_LIMIT_HOUR`, `MATERIALS_LIMIT_DAYS_PER_MIN`, `MATERIALS_LIMIT_DAILY`, `SHARING_MAX_COUNTRIES`, `SHARING_MAX_IPS`, `MAX_DEVICES` (3), `REFUND_GUARANTEE_DAYS` (14), `BUNNY_STREAM_LIBRARY_ID`, `BUNNY_STREAM_TOKEN_KEY`, `NEXT_PUBLIC_BOTID_ENABLED`.

## Admin (B5)
Admin je korisnik čiji je email u `ADMIN_EMAILS` (zarezom odvojeni, mala/velika slova nebitna). U demo režimu je `test@izazoviavanturu.test` (test nalog, `/api/dev/test-login`) uvek admin, pored `ADMIN_EMAILS`. U demo režimu bez `ADMIN_EMAILS` admin je **svaki prijavljen demo korisnik**, a izmene žive samo u memoriji servera (nestaju posle restarta; na Vercel-u nisu deljene između instanci). Sa Supabase-om bez `SUPABASE_SERVICE_ROLE_KEY` admin je samo za čitanje.
Posle svake izmene server zove `revalidatePath` za `/`, `/trip/<slug>` (i stari slug) i `/api/materials/<slug>/preview`.

| Metod | Ruta | Opis |
|---|---|---|
| GET | `/api/admin/status` | `AdminStatus { isAdmin, mode, writable, message }`. Radi i za neprijavljene (`isAdmin: false`). |
| GET | `/api/admin/trips` | `AdminTrip[]` (i neobjavljena), po `sortOrder`. |
| POST | `/api/admin/trips` | body `AdminTripInput` → 201 `AdminTrip`. 409 `slug_taken`. |
| GET | `/api/admin/trips/[id]` | `AdminTrip`. |
| PATCH | `/api/admin/trips/[id]` | body: bilo koji podskup `AdminTripInput` → `AdminTrip`. 409 `slug_taken`. |
| DELETE | `/api/admin/trips/[id]` | `{ ok: true }`. 409 `has_purchases` ako je neko kupio (umesto brisanja postavi `published: false`). |
| GET | `/api/admin/trips/[id]/materials` | `AdminMaterials`. |
| PUT | `/api/admin/trips/[id]/materials` | body `AdminMaterials` (zamenjuje sve odjednom, atomično) → `AdminMaterials` sa novim `id`-jevima. |

Greške (sve admin rute): 401 `unauthorized`, 403 `forbidden` (nije admin), 400 `invalid_body` (+ `issues: { path, message }[]`), 404 `not_found`, 503 `read_only`.

## SEO (B8)
- `src/app/sitemap.ts` (`/sitemap.xml`): početna + objavljena putovanja + pravne stranice (`/uslovi`, `/privatnost`, `/povracaj`) (ISR 1 h, admin izmene ga osvežavaju). `src/app/robots.ts`: u demo režimu `Disallow: /` (preview se ne indeksira); inače blokira `/api/`, `/account`, `/login`, `/checkout/`, `/moja-putovanja/`, `/admin`, `/auth/`.
- `@/lib/seo`:
  - `buildMetadata({ title?, description, path, image?, imageAlt?, noIndex?, type? }): Metadata` (canonical, Open Graph, Twitter, robots).
  - `tripMetadata(trip): Metadata` za `generateMetadata` na `/trip/[slug]`.
  - `tripJsonLd(trip, now?)`: JSON-LD `Product` + `Offer` (cena sa servera, `priceValidUntil` za akciju, bez lažnih ocena). `siteJsonLd()`: Organization + WebSite za početnu.
  - `jsonLdScript(data)`: bezbedan string za `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(tripJsonLd(trip)) }} />`.
  - `absoluteUrl(path)`.
- **Za frontend:** na `/trip/[slug]` koristi `tripMetadata(trip)` (može se spojiti sa postojećim) i ubaci `tripJsonLd`; na početnoj `siteJsonLd()`; zaštićene stranice `noIndex: true`.

## Zaštita (B7)
- **Ograničenje zahteva** (429 `{ error: "rate_limited" }` + zaglavlje `Retry-After` u sekundama): `/api/checkout` 10/min po IP-u i 5/10 min po emailu gosta, `/api/checkout/quote` 30/min, `/api/auth/magic-link` 5/10 min po IP-u i 3/10 min po emailu, `/api/dev-login` 10/min, `/auth/confirm` 20/min. Frontend: „Previše pokušaja, probaj ponovo za X s."
- Skladište: memorija instance; sa `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` deljeno (Upstash). `RATE_LIMIT_DISABLED=1` samo za load test na staging-u.
- **Zaglavlja** (`next.config.ts` → `src/lib/security-headers.ts`) na svim odgovorima: CSP, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`, HSTS (produkcija).
- **CSP za frontend:** dozvoljeni okviri samo YouTube (`youtube-nocookie.com`, `youtube.com`), Vimeo i Lemon Squeezy; slike sa bilo kog `https:` izvora (mape, tile-ovi); skripte samo sa sajta + Vercel Analytics. Ako treba nov spoljni izvor (npr. Google Maps iframe, fontovi sa CDN-a), upiši ga pod „Zahtevi frontend-a".

## Mejlovi (B2)
`EmailProvider` (`@/lib/email`): `resend` kad je `RESEND_API_KEY` postavljen, inače `mock` (sanduče u memoriji, `/api/dev/outbox`). Šabloni (`@/lib/email/templates`, stil B na svetloj podlozi): potvrda kupovine sa linkom za pristup (šalje se jednom po porudžbini, i iz webhook-a i iz mock checkout-a), prijava jednim klikom, „već imaš ovo putovanje", povraćaj novca, zaključan nalog (link za otključavanje), nova prijava (odjavljen najstariji uređaj).
Supabase magic link važi koliko je podešeno u Supabase-u (podrazumevano 1 h) i jednokratan je; posle toga korisnik traži novi na `/login`.

## Env promenljive
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
`PAYMENT_PROVIDER` (`mock` | `lemonsqueezy`, podrazumevano `mock`), `LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID`, `LEMONSQUEEZY_VARIANT_ID`, `LEMONSQUEEZY_WEBHOOK_SECRET`, `NEXT_PUBLIC_SITE_URL`,
`DEMO_MODE` (`1` | `0`; bez Supabase-a podrazumevano uključen), `DEMO_SECRET` (ključ za potpis demo kolačića; bez njega se koristi javno poznat demo ključ),
`TEST_LOGIN_USER`, `TEST_LOGIN_PASSWORD` (test nalog u demo režimu; podrazumevano `test` / `test`),
`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (opciono), `RATE_LIMIT_DISABLED`,
`ADMIN_EMAILS` (npr. `ana@izazoviavanturu.rs,marko@izazoviavanturu.rs`),
`RESEND_API_KEY`, `EMAIL_FROM` (npr. `Izazovi avanturu <kupovina@izazoviavanturu.rs>`), `EMAIL_REPLY_TO` (opciono).

## Tok kupovine (frontend)
**Novi tok (B1, preporučen): kupovina samo sa emailom, bez prijave pre plaćanja.**
1. Klik „Kupi" → sheet sa poljem za email (ako je korisnik već prijavljen, polje se ne prikazuje; `GET /api/me`).
2. `POST /api/checkout { slug, email }` (prijavljen: `{ slug }`).
3. `200` → `window.location.href = checkoutUrl`.
4. Posle uplate provajder vraća na `/account?success=1&trip=<slug>` (gost: `&check_email=1`). Ako `/api/me` nema korisnika, a `check_email=1`: prikaži „Uplata je prošla. Poslali smo ti link za pristup na mejl." (u demo režimu korisnik je već prijavljen, mejl se vidi na `/api/dev/outbox`).
5. Link iz mejla vodi na `/auth/confirm?...&next=/moja-putovanja/<slug>` → korisnik je prijavljen.
6. `409 already_owned`: „Već imaš ovo putovanje. Poslali smo ti link za pristup na mejl." (gost) ili link ka materijalima (prijavljen).

**Stari tok (i dalje radi):** `POST /api/checkout { slug }` bez prijave → `401` → `/login?next=/checkout/<slug>` → posle prijave ponovi.

## Za frontend (B1/B2)
- `/login`: umesto `supabase.auth.signInWithOtp` preporučeno `POST /api/auth/magic-link { email, next }` (naš šablon mejla, radi i u demo režimu; u demo režimu link se vidi na `/api/dev/outbox`). Google prijava ostaje preko Supabase klijenta i `/auth/callback`.
- `/login?error=link_expired`: „Link je istekao ili je već iskorišćen. Pošalji novi."
- `/account?check_email=1` bez prijavljenog korisnika: poruka „Proveri mejl".

## Zahtevi frontend-a
_(frontend ovde dopisuje šta mu treba)_

### Materijali po koracima (`/moja-putovanja/[slug]/priprema|dan/[n]|ruta`)
1. **Napredak na serveru** (sada `localStorage` po korisniku i putovanju, pa se ne prenosi na drugi uređaj):
   `GET /api/materials/[slug]/progress` → `{ done: StepId[]; last: StepId | null }` i `PUT` isto telo → isto. `StepId` = `"priprema" | "ruta" | "dan-<n>"`. Ne broji se u limite za dane; isti čuvar (423 itd.).
2. **`TripDay` / `TripDaySummary`**: `durationMin: number | null` (trajanje puta tog dana, za red „Trajanje" u „Šta danas radiš") i u `TripDay` `tipsMd: string | null` (kratki „Saveti" za desnu kolonu, odvojeno od opisa). Dok ih nema, frontend te redove ne prikazuje.
