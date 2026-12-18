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
  saleEndsAt: string | null;       // ISO; kraj dana po Beogradu (zimi …T22:59:59Z, leti …T21:59:59Z). Prikaz uvek u zoni Europe/Belgrade
  currency: Currency;
  stats: TripStat[];               // 3–4 komada
  youtubeUrl: string | null;
  sortOrder: number;
  trailer?: TripTrailer | null;    // najava za prodajnu stranicu; null / bez polja → ne prikazuje se
}

interface TripTrailer {            // putanje: lokalne `/video/...`, `/images/...` ili `https://`
  loopSrc: string | null;          // tiha petlja za hero (720p); null → hero prikazuje samo poster
  fullSrc: string;                 // cela najava sa zvukom (1080p, 16:9)
  verticalSrc: string | null;      // 9:16 za telefon u uspravnom položaju, ili null
  poster: string;                  // slika pre puštanja (jpg)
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
- `TripDay.durationMin?: number | null`: trajanje puta tog dana u minutima (red „Trajanje"; prikaz npr. „50 min", „2 h 15 min"). Ima ga i `TripDaySummary` (pregled). `null` → red se ne prikazuje.
- `TripDay.tipsMd?: string | null`: kratki „Saveti" za dan (markdown, isti renderer, sa nevidljivim otiskom kupca). **Samo** u `/day/[n]` (i u besplatnom danu pregleda), ne u `TripDaySummary`. `null` → odeljak se ne prikazuje.
- `TripDay.imageUrl?: string | null`: slika dana (lokalna `/images/...`, putanja u privatnom bucket-u `materials` ili `https://`). **Nikad se ne šalje kupcu sirova**: `/day/[n]` je vraća potpisanu kao `TripDayContent.photoUrl` (bez nje: fotografija iz galerije putovanja), a nema je ni u `TripDaySummary` ni u besplatnom danu pregleda. Frontend: kad dan nema video, srednja kolona prikazuje `photoUrl`.
- `TripVideo.posterUrl?: string | null`: sličica videa pre puštanja. U `TripVideoSummary` (pregled i `/day/[n]`) stiže **već potpisana** (1 h) ili `null` → plejer koristi `photoUrl` dana.
- Tabele: `trip_days`, `trip_places`, `trip_videos`, `trip_budget_items`, `trip_packing_items`, kolone `trips.preview_day`, `maps_url`, `pdf_path`, `materials_example` (migracija `0003_materials.sql`), `trip_days.duration_min`, `tips_md` (migracija `0008_materials_progress.sql`, obe nullable), `trip_days.image_url`, `trip_videos.poster_url` (migracija `0010_day_images.sql`, obe nullable). RLS: čitanje samo uz aktivan `access_grants`, osim besplatnog dana i njegovih tačaka.

### Moduli (B11: blueprint sa poglavljima, prvi je `offroad-bih`)
Tipovi: `TripModule`, `TripModuleSummary`, `TripModuleLink`, `TripModuleVideo`, `TripModuleGroup`, `TripModuleContent`, `TripModulePreview`, `TripDownload`, `TripDownloadStatus`, `TripFact`.
- Putovanje ima **ili** module (`modules.length > 0`: poglavlja + dani + „Preuzimanja"), **ili** stari raspored (priprema, dani, ruta). Sva postojeća putovanja imaju `modules: []` i rade kao do sada.
- Novi polja: `TripMaterials`/`TripMaterialsOverview`/`TripMaterialsPreview` dobijaju `modules`, `downloads`, `comingSoonMd` (markdown ili `null`) i `facts` (6 ključnih činjenica: `{ title, value, note }`). Preview još i `previewModule` (besplatni modul sa tekstom i `youtubeId` ili `null`).
- `TripModule.id` je stabilan ASCII ključ (`00_uvod`, `06_dan_1`), deo URL-a `/moja-putovanja/[slug]/modul/[id]` i koraka `modul-<id>`. `group`: `prep` („Pripreme") ili `route` („Ruta dan po dan"). `dayNumber` povezuje modul sa `TripDay` (desna kolona „Šta danas radiš").
- **Video:** `TripModuleSummary.video.ready === false` (nema `videoId`) → prikaži „Video stiže uskoro" i **ne** zovi `/video/[id]` (vraća 409 `video_coming_soon`). Kad je `ready`, plejer ide kroz postojeći `GET /api/materials/[slug]/video/[id]` sa `id` = id modula. Besplatni modul na prodajnoj stranici: samo YouTube (`previewModule.youtubeId`).
- **Sličica modula** (migracija `0012_module_posters.sql`, kolona `trip_modules.poster_url`): `TripModule.posterUrl?: string | null` (iste vrste putanja kao `TripDay.imageUrl`). Kupcu (`modules` u pregledu i `/module/[id]`) `TripModuleSummary.posterUrl` stiže **već potpisan** (1 h); u `previewModule` (besplatni modul, javan) kao obična javna putanja; u javnom spisku modula na prodajnoj stranici je `null`/izostavljen. Bez nje frontend koristi naslovnu sliku ili galeriju putovanja.
- **Linkovi** (`gpx`, `gear`, `link`) stižu samo iz `/module/[id]` i **samo oni koji imaju URL** (`url: null` se ne šalje kupcu).
- **Preuzimanja:** `TripDownload { id, title, fileName, sizeBytes }`; id-jevi su ASCII (`vodic`, `checklista`, `dan-1`, `dan-2`). `TripModule.attachmentId` je id PDF-a koji ide uz modul. U pregledu kupca `downloads: TripDownloadStatus[]` (+ `downloadsLeft`, `maxDownloads` = 5 po fajlu). Za putovanja sa modulima `pdf.available` je `false` (umesto generisanog PDF-a idu ovi fajlovi).
- `TripDay.costCents: 0` → red troškova se ne prikazuje (dani offroad-bih nemaju procenu troškova).
- `TripStatIcon` dobija `terrain` (van asfalta) i `vehicle` (vozilo).
- Tabele (migracija `0009_modules.sql`): `trip_modules`, `trip_downloads`, kolone `trips.facts jsonb`, `trips.coming_soon_md`, `download_tokens.file_id`, `purchases.file_downloads jsonb`; RPC `trip_materials_outline(slug)` (javni spisak modula i preuzimanja bez sadržaja) i `record_file_download`. RLS: modul se čita uz pristup ili kad je `free_preview`; `trip_downloads` samo uz pristup.
- **Fajlovi:** bez Supabase-a iz `content/materials/<putovanje>/<fajl>.pdf` (nije u `public/`, nema javni URL; u serverless paket ulazi preko `outputFileTracingIncludes`). Sa Supabase service role ključem iz privatnog bucket-a `materials`, ista putanja (`offroad-bih/kompletan-vodic.pdf`); ako fajla nema u bucket-u, čita se lokalna kopija.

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
**Najava (`Trip.trailer`):** kolona `trips.trailer jsonb` (migracija `0011_trip_trailer.sql`), admin polje `trailer` u `AdminTripInput` (PATCH prima `null` za gašenje). Validacija: lokalno samo `/video/...` ili `/images/...` (bez `..`, video `mp4/webm/m4v/mov`, poster `jpg/png/webp/avif`) ili `https://`. Fajlovi su javni (promo), u `public/video/<slug>/`, uvoze se sa `scripts/import-media.mjs` (vidi `docs/media.md`). U seed-u je uključena za `offroad-bih` (`OFFROAD_TRAILER` u `src/lib/db/seed-data.ts`), ostala putovanja imaju `null`.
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
| GET | `/api/materials/[slug]/module/[id]` | `TripModuleContent`: modul sa **nevidljivim otiskom kupca** u opisu, linkovi samo sa URL-om, `watermark`. Isti čuvar kao `/day/[n]` (broji se u „dane na minut"); modul vezan za dan se beleži kao otvoren dan (pravilo za povraćaj). 404 za nepostojeći modul. |
| POST | `/api/materials/[slug]/download/[fileId]` | `PdfDownloadLink` za jedan PDF iz `downloads` (`url` = `/api/downloads/file?token=…`, 10 min, jednokratan). 409 `download_limit` posle 5 preuzimanja **tog fajla**, 404 za nepoznat fajl. |
| GET | `/api/downloads/file?token=` | Sam PDF (`attachment`, ime fajla po RFC 5987, npr. „Dan 1 - Sarajevo - Igman - Bjelašnica.pdf"). Pri preuzimanju se na **svaku stranu** u podnožje upiše „Pripremljeno za <email> · porudžbina …", a email i porudžbina i u metapodatke (Subject, Keywords). Traži istog prijavljenog korisnika. 410 `token_expired`, 409 `download_limit`, 403 `forbidden` (tuđ token), 404 `not_found` (fajl nedostaje). Preuzimanje se računa kao preuzet PDF u pravilu za povraćaj. |
| GET | `/api/materials/[slug]/progress` | `MaterialsProgress` `{ completed: MaterialsStepId[]; lastStep: MaterialsStepId \| null; updatedAt: string \| null }` za prijavljenog kupca. Bez sačuvanog napretka: `{ completed: [], lastStep: null, updatedAt: null }`. |
| PUT | `/api/materials/[slug]/progress` | Telo `{ completed: MaterialsStepId[]; lastStep: MaterialsStepId \| null }` (bez drugih polja) zamenjuje napredak i vraća sačuvan `MaterialsProgress` (`updatedAt` sa servera). `MaterialsStepId` = `"priprema" \| "ruta" \| "dan-<n>" \| "modul-<id>" \| "preuzimanja"`; dozvoljeni su samo koraci koji postoje u putovanju (`dan-1..N`, `ruta` samo kad ima tačaka; za putovanja sa modulima samo `modul-<id>` postojećih modula i `preuzimanja`), najviše 64 stavke, telo do 4 KB. 400 `invalid_body`, 413 `payload_too_large`. |
| GET | `/api/downloads/pdf/[token]` | Sam PDF (`application/pdf`, `attachment`). Generiše se u trenutku preuzimanja: naslov, dani, budžet, pakovanje; email kupca i broj porudžbine u podnožju svake strane i u metapodacima. Traži istog prijavljenog korisnika. 410 `token_expired` (istekao/iskorišćen), 409 `download_limit`. |
| GET | `/api/assets/[...path]?exp=&sig=` | Demo i lokalne slike: HMAC-potpisan proxy (ističe za 1 h). Sa Supabase-om privatni fajlovi iz bucket-a `materials` idu preko Supabase potpisanih URL-ova (`signAssetUrl`). 403 za loš/istekao potpis. |

**Za frontend:**
- `/moja-putovanja/[slug]` dobija `TripMaterialsOverview` sa servera (`getMaterialsOverviewForUser`) i učitava svaki dan tek kad se otvori (`/day/n`, keš u memoriji stranice, bez unapred učitavanja).
- `watermark` se prikazuje tiho (t6, `--ink-2`, bez akcenta) na dnu svake kartice dana, ispod mape/budžeta/pakovanja i kao plutajući poluprovidan sloj preko videa. Uvek sa servera, nikad iz klijenta.
- Odgovor 423 → ekran „Pristup je privremeno zaključan" sa dugmetom „Pošalji link ponovo" (`POST /api/account/unlock`).
- **Napredak** (`/progress`): isti pristup (401/403/404) i zaključan nalog (423) kao ostale rute, ali **ne** prolazi kroz limite čuvara (ne troši „dane na minut" ni satni limit i ne beleži se u dnevnik pristupa); ima svoj limit 120 zahteva / 10 min po nalogu (429). Klijent spaja serverski napredak sa `localStorage` (unija `completed`, noviji `lastStep`) i šalje izmene sa odlaganjem; greške su tihe. Skladište: tabela `material_progress` (0008, RLS: samo svoj red i samo uz aktivan pristup; server piše preko service role), u demo režimu memorija servera (po instanci).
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

## Merch (B10, izlog za partnersku firmu)
Spec: `docs/merch.md`. Partner (proizvođač garderobe) je **prodavac**: izrađuje, pakuje, fiskalizuje i **naplaćuje** (pouzeće, svoj link za plaćanje, uplata na račun / IPS). Mi smo izlog + prijem porudžbina + konzola + API. Novac za merch ne prolazi kroz nas; **merch nikad ne ide preko Lemon Squeezy-ja** (zabranjuje fizičku robu). Digitalno i merch se nikad ne mešaju u istoj korpi.

Tipovi: `src/types/merch.ts` (izvezeni iz `@/types`): `MerchProduct`, `MerchVariant`, `MerchColor`, `MerchImage`, `MerchSizeChart`, `MerchPartnerPublic`, `MerchQuote`/`MerchQuoteLine`, `MerchOrderRequest`, `MerchCustomer`, `MerchOrderPublic`, `MerchOrderCreated`, `MerchOrder`, `MerchOrderSummary`, `MerchOrderUpdate`, `MerchOrderStatus`, `MerchPaymentMethod`, `PartnerStatus`, `PartnerOrdersResponse`, `MerchProductInput`, `MerchPartnerSettingsView`/`Input`/`Response`, `MerchApiKey`, `MerchApiKeyCreated`, `PartnerKeysResponse`, `MerchSalesOverview`, `MerchWebhookPayload`.
- Iznosi su u **para** (1/100 RSD), valuta `RSD`; prikaz `formatPrice(cents, "RSD")` → `"2.490 RSD"`.
- Statusi: `new` Nova · `confirmed` Potvrđena · `awaiting_payment` Čeka uplatu · `in_production` U izradi · `shipped` Poslata (+ broj pošiljke i kurir) · `delivered` Isporučena · `cancelled` Otkazana · `returned` Vraćena. Prelazi: `STATUS_TRANSITIONS` u `@/lib/merch/status` (napred; `cancelled`/`returned` su kraj). Otkazivanje vraća zalihe.
- Dostupnost varijante: `in_stock` (zalihe > 0) · `made_to_order` (uvek dostupna, isporuka + rok izrade) · `sold_out`. Najviše 10 komada po stavci, 20 stavki.
- Isporuka: `delivery.priceCents`, besplatna od `delivery.freeOverCents`; rok `delivery.daysMin–daysMax` radnih dana (+ `production` ako ima stavki po porudžbini).

### Funkcije za server komponente (`@/lib/merch/catalog`)
- `getActiveProducts(): Promise<MerchProduct[]>` (po `sortOrder`), `getProductBySlug(slug)`, `getPartnerPublic(): Promise<MerchPartnerPublic>`.
- Pomoćnici: `variantAvailability(v)`, `variantMaxQuantity(v)`, `variantPrice(p, v)`, `productSoldOut(p)`, `productFromPrice(p) → { cents, varies }`, `productImageFor(p, colorKey)`.
- `/merch` i `/merch/[slug]` su ISR (`revalidate = 300`); izmene u konzoli zovu `revalidatePath`. Zalihe na stranici mogu kasniti do 5 min; prava provera je u `/api/merch/quote` i pri porudžbini.
- `getOrderForBuyer(id, token)` (`@/lib/merch/orders`): za server stranicu `/merch/porudzbina/[id]?t=`.

### Kupac (bez naloga)
| Metod | Ruta | Opis |
|---|---|---|
| POST | `/api/merch/quote` | body `MerchQuoteRequest { items: { variantId, quantity }[] }` → `MerchQuote` (cene i zalihe sa servera, isporuka, `partner`). Stavka koje nema: `quantity: 0` + `issue` (`not_found` \| `sold_out` \| `quantity_reduced`); `ok: false`. 400 `invalid_body`, 429 (60/min). |
| POST | `/api/merch/orders` | body `MerchOrderRequest` → 201 `MerchOrderCreated { order, token, statusPath }`. Validacija: ime i prezime (2 reči), telefon (8–15 cifara), email opcion, adresa, grad, poštanski broj (5 cifara), napomena ≤ 500, `paymentMethod` mora biti uključen kod partnera, `acceptTerms: true`, `website` (zamka) prazno. `expectedTotalCents` (ukupno koje je kupac video): ako se razlikuje → 409. Greške: 400 `invalid_body` (+ `issues`), 409 `cart_changed` (+ `quote`: novi obračun, prikaži ga), 422 `payment_method_unavailable`, 429 (10 / 10 min po IP-u), 403 `bot_detected`. Posle uspeha: isprazni korpu i idi na `statusPath` (+ `&nova=1` za ekran potvrde). |
| GET | `/api/merch/orders/[id]?t=` | `MerchOrderPublic` (status, vremenska linija, broj pošiljke, kurir, link za plaćanje, podaci partnera). Pogrešan token i nepostojeća porudžbina → isti 404. `Cache-Control: private, no-store`. |

Token statusa = HMAC-SHA256(`MERCH_SECRET`, id); u bazi samo SHA-256 tokena. Ne ističe.

### Partnerska konzola (`/partner`, sesija)
Uloga (`PartnerStatus.role`): `partner` = email u `PARTNER_EMAILS` (u demo režimu i test nalog `test`/`test`), menja sve; `admin` = `ADMIN_EMAILS` (art direktor), **samo čita** + pregled prodaje. Ostali 403.

| Metod | Ruta | Opis |
|---|---|---|
| GET | `/api/partner/status` | `PartnerStatus { role, writable, email, mode, message }` (i za neprijavljene). |
| GET | `/api/partner/orders?status=&q=` | `PartnerOrdersResponse { orders: MerchOrderSummary[], counts }` (`counts` bez filtera; `q`: broj, ime, telefon, email, grad, broj pošiljke). |
| GET | `/api/partner/orders/[id]` | `MerchOrder` (sa `events`). |
| PATCH | `/api/partner/orders/[id]` | body `MerchOrderUpdate { status?, trackingNumber?, courier?, paymentLink?, note? }` → `MerchOrder`. 409 `invalid_transition`, 400 `tracking_required` (za `shipped`; kurir podrazumevano iz podešavanja), `paymentLink` mora biti `https://`. Kupac dobija mejl kad se promeni status ili stigne link za plaćanje. |
| GET | `/api/partner/orders/export?status=&q=` | CSV (UTF-8 sa BOM, separator `;`, red po stavci). |
| GET / POST | `/api/partner/products` | `MerchProduct[]` (i skriveni) / body `MerchProductInput` → 201. 409 `slug_taken`. |
| GET / PUT / DELETE | `/api/partner/products/[id]` | PUT zamenjuje ceo proizvod (varijante sa `id` se menjaju, bez `id` su nove). DELETE: 409 `has_orders` (sakrij umesto brisanja). Slike: URL-ovi `/images/...` ili `https://`. |
| GET / PUT | `/api/partner/settings` | `MerchPartnerSettingsResponse { settings, webhookSecret? }`. Tajne se nikad ne vraćaju (`telegramTokenSet`, `secretSet`); `webhook.rotateSecret: true` vraća novu tajnu **jednom**. |
| GET / POST | `/api/partner/keys` | `PartnerKeysResponse { keys, log }` (poslednjih 50 poziva API-ja) / body `{ name }` → 201 `MerchApiKeyCreated { key, secret }` (`secret` samo sada). |
| DELETE | `/api/partner/keys/[id]` | Opoziv → `{ ok: true }`. |
| GET | `/api/partner/overview` | `MerchSalesOverview`. |

Greške: 401 `unauthorized`, 403 `forbidden` / `read_only` (admin pokušava izmenu), 400 `invalid_body` (+ `issues`), 404 `not_found`, 503 `read_only` (nema service role ključa).

### Partner API v1 (Bearer ključ)
`Authorization: Bearer iap_…` (ključ iz konzole, u bazi samo SHA-256). 120 zahteva/min po ključu (`X-RateLimit-Limit`, `X-RateLimit-Remaining`), 300/min po IP-u, 20 loših ključeva / 10 min po IP-u → 429 `rate_limited` + `Retry-After`. Svaki poziv se beleži (`partner_api_log`: ključ, metod, putanja, status, HMAC IP-a; vidi se u konzoli). Partner-facing opis sa primerima: `docs/partner-api.md`.

| Metod | Ruta | Opis |
|---|---|---|
| GET | `/api/partner/v1/orders?status=&since=&limit=` | `{ orders: MerchOrder[] }`, najnovije prve; `since` (ISO) = menjane posle tog trenutka; `limit` ≤ 500 (podrazumevano 100). |
| GET | `/api/partner/v1/orders/[id]` | `MerchOrder`. |
| PATCH | `/api/partner/v1/orders/[id]` | kao u konzoli; događaj ima `actor: "api"`. |
| GET | `/api/partner/v1/products` | `{ products: MerchProduct[] }`. |
| PUT | `/api/partner/v1/products` | body `{ products: [{ id \| slug, active?, priceCents?, variants?: [{ id \| sku, stock?, madeToOrder?, priceCents?, active? }] }] }` → `{ products }`. |

Greške: 401 `invalid_api_key`, 400 `invalid_body`, 404 `not_found`, 409 `invalid_transition`, 400 `tracking_required`, 429 `rate_limited`.

### Obaveštenja partneru i kupcu
- Nova porudžbina: mejl kupcu (`merch_order_buyer`, samo ako je ostavio email), mejl partneru (`merch_order_partner`, na `notifications.email` ili prvi iz `PARTNER_EMAILS`), Telegram `sendMessage` (ako su postavljeni bot token i chat id), webhook `order.created`.
- Promena statusa / nov link za plaćanje: mejl kupcu (`merch_status`); `cancelled` → webhook `order.cancelled`.
- Webhook: `POST` JSON `MerchWebhookPayload`, zaglavlja `X-IA-Event`, `X-IA-Delivery`, `X-IA-Signature: t=<unix>,v1=<HMAC-SHA256(tajna, "<t>.<telo>")>`; jedan pokušaj, 5 s. Provera: `verifyWebhookSignature` (`@/lib/merch/webhook`).
- Pregled šablona: `/api/dev/email-preview?kind=merch_order_buyer|merch_order_partner|merch_status`.

### Baza (`0007_merch.sql`) i demo
Tabele `products`, `product_variants`, `product_images`, `size_charts`, `partner_settings` (jedan red), `merch_orders`, `merch_order_items`, `merch_order_events`, `partner_api_keys`, `partner_api_log`, `merch_staff`. RLS: javno samo aktivni proizvodi; porudžbine i podešavanja samo `is_merch_staff()`; kupac preko RPC `merch_order_by_token(id, token)`. Porudžbina je atomična (RPC `merch_create_order`: zaključava varijante i umanjuje zalihe), otkazivanje vraća zalihe (`merch_restock`). Bez Supabase-a: seed iz `src/lib/merch/seed.ts` (6 primer proizvoda, „Primer Partner d.o.o.") i porudžbine u memoriji servera.

### Env
`PARTNER_EMAILS` (zarezom odvojeni emailovi partnera), `MERCH_SECRET` (HMAC za token statusa; bez njega se izvodi iz `PROTECTION_SECRET`).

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
`PARTNER_EMAILS`, `MERCH_SECRET` (merch, vidi gore),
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
