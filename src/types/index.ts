// Deljeni tipovi između frontend-a i backend-a. Vlasnik: backend (vidi docs/api-contract.md).

export type Currency = "EUR";

export type TripStatIcon =
  | "distance"
  | "altitude"
  | "temperature"
  | "budget"
  | "days"
  | "countries"
  | "snow"
  | "terrain"
  | "vehicle";

export interface TripStat {
  icon: TripStatIcon;
  value: string;
  label: string;
}

export interface Trip {
  id: string;
  slug: string;
  title: string;
  region: string;
  country: string;
  dateLabel: string;
  coverImage: string;
  gallery: string[];
  summary: string;
  descriptionMd: string;
  includes: string[];
  agencyPriceCents: number;
  diyBudgetCents: number;
  priceCents: number;
  salePriceCents: number | null;
  saleEndsAt: string | null;
  currency: Currency;
  stats: TripStat[];
  youtubeUrl: string | null;
  sortOrder: number;
  /** Najava (promo video) za prodajnu stranicu, ili `null` / bez polja kad je nema. */
  trailer?: TripTrailer | null;
}

/**
 * Najava putovanja. Putanje su lokalne (`/video/<slug>/...`, `/images/...`) ili `https://`.
 * - `loopSrc`: kratka tiha petlja za hero (720p); `null` → hero prikazuje samo `poster`.
 * - `fullSrc`: cela najava sa zvukom (1080p, 16:9).
 * - `verticalSrc`: vertikalna verzija (9:16) za telefon u uspravnom položaju, ili `null`.
 * - `poster`: slika pre puštanja (jpg).
 */
export interface TripTrailer {
  loopSrc: string | null;
  fullSrc: string;
  verticalSrc: string | null;
  poster: string;
}

export interface EffectivePrice {
  cents: number;
  originalCents: number | null;
  onSale: boolean;
  currency: Currency;
}

export type PurchaseStatus = "pending" | "paid" | "refunded";

export interface Purchase {
  id: string;
  tripId: string;
  status: PurchaseStatus;
  createdAt: string;
}

export interface MeResponse {
  user: { id: string; email: string } | null;
  purchases: Purchase[];
  /** Demo režim (bez Supabase-a): prijava i kupovine su lažne, prikaži „Demo" oznaku. */
  demo: boolean;
}

export interface CheckoutRequest {
  slug: string;
  /**
   * Obavezan kad korisnik NIJE prijavljen (kupovina samo sa emailom): nalog se pravi tiho,
   * a pristup stiže mejlom (magic link). Kad je korisnik prijavljen, ignoriše se.
   */
  email?: string;
  /** Kod za popust (npr. iz `?code=` u URL-u). Neispravan kod → 400 `invalid_code`. */
  code?: string;
}

/** Status koda za popust. `provider` = kod nije naš, proverava ga Lemon Squeezy na stranici za plaćanje. */
export type DiscountCodeStatus = "none" | "applied" | "invalid" | "expired" | "not_applicable" | "exhausted" | "provider";

export interface AppliedDiscount {
  code: string;
  percentOff: number | null;
  amountOffCents: number | null;
  /** Koliko kupac štedi u odnosu na `price.cents`. */
  savedCents: number;
}

/** `POST /api/checkout/quote`: cena za prikaz u sheet-u pre plaćanja (uvek računata na serveru). */
export interface CheckoutQuoteRequest {
  slug: string;
  code?: string;
}

export interface CheckoutQuote {
  slug: string;
  /** Cena pre koda (akcija već uračunata). */
  price: EffectivePrice;
  discount: AppliedDiscount | null;
  /** Konačna cena koju kupac plaća (EUR centi). */
  totalCents: number;
  codeStatus: DiscountCodeStatus;
}

export interface CheckoutResponse {
  /** Apsolutni URL: Lemon Squeezy checkout ili (mock) /api/mock-checkout/complete. */
  checkoutUrl: string;
  /** `true` kad je kupovina bez prijave (samo email): posle uplate prikaži „Proveri mejl". */
  guest: boolean;
}

/** Telo greške svih API ruta. */
export interface ApiError {
  error:
    | "unauthorized"
    | "invalid_body"
    | "invalid_email"
    | "not_found"
    | "invalid_credentials"
    | "already_owned"
    | "checkout_failed"
    | "invalid_signature"
    | "invalid_json"
    | "webhook_error"
    | "store_failed"
    | "account_failed"
    | "rate_limited"
    | "email_failed"
    | "forbidden"
    | "read_only"
    | "slug_taken"
    | "has_purchases"
    | "invalid_code"
    | "locked"
    | "bot_detected"
    | "token_expired"
    | "download_limit"
    | "not_eligible"
    | "refund_failed"
    | "video_unavailable"
    | "cart_changed"
    | "payment_method_unavailable"
    | "invalid_transition"
    | "tracking_required"
    | "invalid_token"
    | "invalid_api_key"
    | "video_coming_soon";
}

export type EmailKind =
  | "purchase_confirmation"
  | "magic_link"
  | "refund"
  | "account_locked"
  | "new_device"
  | "merch_order_buyer"
  | "merch_order_partner"
  | "merch_status";

/** Mejl iz mock sandučeta (`GET /api/dev/outbox`, samo demo / lokalno). */
export interface OutboxEmail {
  id: string;
  to: string;
  subject: string;
  kind: EmailKind;
  html: string;
  text: string;
  /** Svi linkovi iz mejla (npr. magic link), da se tok klikne bez pravog mejla. */
  links: string[];
  createdAt: string;
}

export interface OutboxResponse {
  emails: OutboxEmail[];
}

/** `POST /api/auth/magic-link`: šalje link za prijavu na email (uvek `{ ok: true }`, bez otkrivanja da li nalog postoji). */
export interface MagicLinkRequest {
  email: string;
  /** Relativna putanja posle prijave (podrazumevano `/account`). */
  next?: string;
}

export interface DevLoginResponse {
  user: { id: string; email: string };
}

/** `POST /api/dev/test-login` (samo demo režim): test nalog sa svim putovanjima i admin pravima. */
export interface TestLoginRequest {
  username: string;
  password: string;
}

export interface TestLoginResponse {
  user: { id: string; email: string };
}

export interface MagicLinkResponse {
  ok: true;
}

// ───────────────────────── Materijali (posle kupovine) ─────────────────────────

export type TransportMode =
  | "plane"
  | "train"
  | "bus"
  | "car"
  | "taxi"
  | "walk"
  | "ski"
  | "cable_car"
  | "boat"
  | "bike";

/** Jedan dan putovanja (kartica u stories stilu). */
export interface TripDay {
  id: string;
  dayNumber: number; // 1, 2, 3...
  title: string;
  routeFrom: string;
  routeTo: string;
  transport: TransportMode[];
  descriptionMd: string;
  /** Procena troška tog dana po osobi (EUR centi). */
  costCents: number;
  costNote: string | null;
  distanceKm: number | null;
  /** Trajanje puta tog dana u minutima (red „Trajanje"). Nema → `null`/izostavljeno, red se ne prikazuje. */
  durationMin?: number | null;
  /** Kratki saveti za dan (markdown, isti renderer kao `descriptionMd`). Samo u `/day/[n]`, ne u pregledu. */
  tipsMd?: string | null;
  /**
   * Slika dana: lokalna putanja (`/images/trips/<slug>/dan-1.jpg`), putanja u privatnom bucket-u `materials`
   * ili `https://` URL. Kupcu se NE šalje sirova: stiže potpisana kao `TripDayContent.photoUrl`.
   */
  imageUrl?: string | null;
}

export type PlaceKind = "sleep" | "food" | "sight" | "nature" | "activity" | "transport" | "viewpoint" | "shop";

/** Tačka na mapi. */
export interface TripPlace {
  id: string;
  name: string;
  kind: PlaceKind;
  lat: number;
  lng: number;
  googleMapsUrl: string;
  /** Dan kom pripada; `null` = važi za celo putovanje. */
  dayNumber: number | null;
  note: string | null;
}

export interface VideoChapter {
  startSec: number;
  title: string;
}

/** Gde živi video: YouTube (besplatno / primeri), Bunny Stream ili Vimeo (privatno, potpisani linkovi). */
export type VideoProviderName = "youtube" | "vimeo" | "bunny";

export interface TripVideo {
  id: string;
  title: string;
  provider: VideoProviderName;
  /** YouTube id, Bunny Stream video GUID ili Vimeo id (`123456789` ili `123456789:privatniHash`). Ne ceo URL. */
  videoId: string;
  durationSec: number;
  chapters: VideoChapter[];
  dayNumber: number | null;
  /**
   * Sličica pre puštanja (iste vrste putanja kao `TripDay.imageUrl`). U `TripVideoSummary` (pregled i dan)
   * stiže već potpisana (ističe za 1 h) ili `null` → plejer koristi fotografiju dana.
   */
  posterUrl?: string | null;
}

export type BudgetCategory = "transport" | "accommodation" | "food" | "activities" | "tickets" | "gear" | "other";

export interface TripBudgetItem {
  id: string;
  category: BudgetCategory;
  label: string;
  /** Po osobi, EUR centi. */
  amountCents: number;
  dayNumber: number | null;
  note: string | null;
}

export type PackingCategory = "documents" | "clothes" | "gear" | "tech" | "health" | "other";

export interface TripPackingItem {
  id: string;
  category: PackingCategory;
  label: string;
  /** Obavezno (bez ovoga ne kreći). */
  essential: boolean;
  note: string | null;
}

export interface MaterialsCounts {
  days: number;
  places: number;
  videos: number;
  videoMinutes: number;
  budgetItems: number;
  packingItems: number;
}

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

// ───────────────────────── Moduli (blueprint sa poglavljima, npr. offroad-bih) ─────────────────────────

/** Ključna činjenica putovanja („Ukupna dužina", „530 km", „Sarajevo → Mostar"). */
export interface TripFact {
  title: string;
  value: string;
  note: string | null;
}

/** Link ispod videa modula. `url: null` = još ne postoji; kupcu se takav link ne šalje. */
export interface TripModuleLink {
  kind: "gpx" | "gear" | "link";
  title: string;
  url: string | null;
}

/** Video modula. `videoId: null` = video stiže uskoro (prikaži „Video stiže uskoro", ne grešku). */
export interface TripModuleVideo {
  provider: VideoProviderName;
  videoId: string | null;
  durationSec: number;
}

/** Grupa u levoj koloni: „Pripreme" ili „Ruta dan po dan". */
export type TripModuleGroup = "prep" | "route";

/**
 * Modul blueprinta: poglavlje (Uvod, Poglavlje 1…) ili dan rute (Dan 1…). Putovanja sa modulima
 * (`modules.length > 0`) se prikazuju kao niz modula; putovanja bez njih rade kao do sada (priprema, dani, ruta).
 * Novi moduli (npr. dani 3–8) se samo dodaju u niz, bez izmena koda.
 */
export interface TripModule {
  /** Stabilan ASCII ključ, npr. „00_uvod", „06_dan_1" (deo URL-a i id koraka `modul-<id>`). */
  id: string;
  /** „00", „06.1". */
  number: string;
  /** „Uvod", „Poglavlje 1", „Dan 1". */
  label: string;
  title: string;
  descriptionMd: string;
  group: TripModuleGroup;
  video: TripModuleVideo | null;
  /** Id preuzimanja (`TripDownload.id`) koje ide uz modul, ili `null`. */
  attachmentId: string | null;
  links: TripModuleLink[];
  /** Besplatan pregled na prodajnoj stranici. */
  freePreview: boolean;
  /** Za dane: veza sa `TripDay` (polazak, dolazak, km) za „Šta danas radiš". */
  dayNumber: number | null;
  sortOrder: number;
  /**
   * Sličica modula (poster plejera i „Video stiže uskoro"): lokalna `/images/...`, putanja u bucket-u
   * `materials` ili `https://`. Kupcu se ne šalje sirova (vidi `TripModuleSummary.posterUrl`).
   */
  posterUrl?: string | null;
}

/** Modul bez teksta, video id-ja i linkova (pregled; sadržaj stiže iz `/module/[id]`). */
export interface TripModuleSummary {
  id: string;
  number: string;
  label: string;
  title: string;
  group: TripModuleGroup;
  /** `ready: false` → „Video stiže uskoro". */
  video: { provider: VideoProviderName; durationSec: number; ready: boolean } | null;
  attachmentId: string | null;
  freePreview: boolean;
  dayNumber: number | null;
  sortOrder: number;
  /**
   * Sličica modula: kupcu (pregled i `/module/[id]`) **potpisana** (1 h); u `previewModule` (besplatni modul)
   * javna putanja; u javnom spisku modula `null`. `null`/nema → naslovna slika ili galerija putovanja.
   */
  posterUrl?: string | null;
}

/** PDF za preuzimanje (fajl se pečatira emailom kupca u trenutku preuzimanja). */
export interface TripDownload {
  /** Stabilan ASCII id: „vodic", „checklista", „dan-1". */
  id: string;
  title: string;
  /** Ime fajla pri preuzimanju (sme da ima č, ć, š, ž). */
  fileName: string;
  /** Veličina originala u bajtovima (`null` = nepoznato). */
  sizeBytes: number | null;
}

/** Preuzimanje u pregledu kupca: koliko je preuzimanja ostalo za ovaj fajl. */
export interface TripDownloadStatus extends TripDownload {
  downloadsLeft: number;
  maxDownloads: number;
}

/** `GET /api/materials/[slug]/module/[id]`: jedan modul sa nevidljivim otiskom kupca. */
export interface TripModuleContent {
  module: TripModuleSummary & {
    descriptionMd: string;
    /** Samo linkovi koji imaju URL. */
    links: (TripModuleLink & { url: string })[];
  };
  watermark: string;
}

/** Besplatni modul na prodajnoj stranici (javno, bez otiska). */
export interface TripModulePreview extends TripModuleSummary {
  descriptionMd: string;
  /** YouTube id besplatnog videa, ili `null` (→ „Video stiže uskoro"). */
  youtubeId: string | null;
}

/** Puni materijali (`GET /api/materials/[slug]`, samo uz pristup). */
export interface TripMaterials {
  tripId: string;
  slug: string;
  title: string;
  /** `true` = izmišljen primer sadržaja (prikaži oznaku „Primer sadržaja"). */
  isExample: boolean;
  /** Redni broj dana koji je besplatan uzorak (`null` = nema uzorka). */
  previewDay: number | null;
  /** Cela ruta u Google Maps (lista ili ruta), za dugme „Otvori u Google Maps". */
  mapsUrl: string | null;
  /** Privremeni (potpisani) URL PDF-a za offline, ili `null` dok PDF ne postoji. */
  pdfUrl: string | null;
  days: TripDay[]; // sortirano po dayNumber
  places: TripPlace[];
  videos: TripVideo[];
  budget: TripBudgetItem[];
  /** Zbir `budget` po osobi (EUR centi). */
  budgetTotalCents: number;
  packing: TripPackingItem[];
  counts: MaterialsCounts;
  bounds: MapBounds | null;
  /** Moduli (sortirano po `sortOrder`); prazno = staro putovanje (priprema, dani, ruta). */
  modules: TripModule[];
  downloads: TripDownload[];
  /** Tekst „Uskoro" (markdown) ili `null`. */
  comingSoonMd: string | null;
  /** Ključne činjenice (hero prodajne stranice); prazno = nema ih. */
  facts: TripFact[];
}

/** Javni pregled (`GET /api/materials/[slug]/preview`): samo besplatni dan + brojevi. */
export interface TripMaterialsPreview {
  slug: string;
  isExample: boolean;
  previewDay: number | null;
  /** Besplatni dan (otključana kartica) ili `null`. */
  day: TripDay | null;
  /** Tačke besplatnog dana. */
  dayPlaces: TripPlace[];
  counts: MaterialsCounts;
  /** Okvir svih tačaka (za zamućen pregled mape), bez samih tačaka. */
  bounds: MapBounds | null;
  /** Spisak modula (zaključani, bez sadržaja); prazno = staro putovanje. */
  modules: TripModuleSummary[];
  /** Besplatni modul (tekst + YouTube id ako postoji) ili `null`. */
  previewModule: TripModulePreview | null;
  downloads: TripDownload[];
  comingSoonMd: string | null;
  facts: TripFact[];
}

// ───────────────────────── Materijali dan po dan + zaštita sadržaja ─────────────────────────

/** Dan bez teksta (za trake napretka i listu): opis stiže tek iz `/day/[n]`. */
export type TripDaySummary = Omit<TripDay, "descriptionMd" | "costNote" | "tipsMd" | "imageUrl">;

/** Video bez id-ja: link za plejer se traži posebno (`/video/[id]`), potpisan i kratkog veka. */
export type TripVideoSummary = Omit<TripVideo, "videoId">;

export interface PdfStatus {
  /** PDF može da se napravi (putovanje ima bar jedan dan). */
  available: boolean;
  /** Koliko preuzimanja je ostalo za ovu kupovinu (od `maxDownloads`). */
  downloadsLeft: number;
  maxDownloads: number;
}

/** `GET /api/materials/[slug]`: pregled kupljenog putovanja BEZ teksta dana. */
export interface TripMaterialsOverview {
  tripId: string;
  slug: string;
  title: string;
  isExample: boolean;
  previewDay: number | null;
  mapsUrl: string | null;
  pdf: PdfStatus;
  days: TripDaySummary[];
  places: TripPlace[];
  videos: TripVideoSummary[];
  budget: TripBudgetItem[];
  budgetTotalCents: number;
  packing: TripPackingItem[];
  counts: MaterialsCounts;
  bounds: MapBounds | null;
  /** Vodeni žig sa servera (iz sesije), npr. „Pripremljeno za ana@example.com". */
  watermark: string;
  /** Moduli bez teksta (prazno = staro putovanje: priprema, dani, ruta). */
  modules: TripModuleSummary[];
  /** PDF-ovi za preuzimanje sa brojem preostalih preuzimanja po fajlu. */
  downloads: TripDownloadStatus[];
  comingSoonMd: string | null;
  facts: TripFact[];
}

/** `GET /api/materials/[slug]/day/[n]`: jedan dan (tekst sa nevidljivim otiskom kupca). */
export interface TripDayContent {
  day: TripDay;
  places: TripPlace[];
  videos: TripVideoSummary[];
  /**
   * Potpisan URL fotografije dana (ističe za 1 h) ili `null`: `TripDay.imageUrl`, a bez nje fotografija
   * iz galerije putovanja. (`day.imageUrl` se ne šalje.)
   */
  photoUrl: string | null;
  watermark: string;
}

/** `GET /api/materials/[slug]/video/[id]`: link za plejer (Bunny/Vimeo potpisan, ističe). */
export interface VideoEmbed {
  provider: VideoProviderName;
  embedUrl: string;
  /** ISO; `null` = link ne ističe (YouTube). */
  expiresAt: string | null;
  watermark: string;
}

/**
 * Id koraka materijala: „Pre puta", „Cela ruta", dan (`dan-3`), modul (`modul-00_uvod`) ili „Preuzimanja".
 * Putovanja sa modulima imaju samo `modul-*` i `preuzimanja`.
 */
export type MaterialsStepId = "priprema" | "ruta" | "preuzimanja" | `dan-${number}` | `modul-${string}`;

/** `GET/PUT /api/materials/[slug]/progress`: pređeni koraci i poslednji otvoren korak, po korisniku i putovanju. */
export interface MaterialsProgress {
  completed: MaterialsStepId[];
  lastStep: MaterialsStepId | null;
  /** ISO; `null` = korisnik još nema sačuvan napredak. */
  updatedAt: string | null;
}

/** `POST /api/materials/[slug]/pdf` i `POST /api/materials/[slug]/download/[fileId]`: jednokratan link za preuzimanje (10 min). */
export interface PdfDownloadLink {
  url: string;
  expiresAt: string;
  /** Preostala preuzimanja POSLE ovog. */
  downloadsLeft: number;
}

export type LockReason = "rate" | "sharing" | "manual";

/** 423 za zaključan nalog: pristup materijalima je privremeno zatvoren do otključavanja preko mejla. */
export interface LockedError {
  error: "locked";
  reason: LockReason;
  /** Maskiran email na koji je poslat link, npr. „a••@example.com". */
  emailHint: string;
  /** ISO: kad se zaključavanje samo skida. */
  until: string;
}

export interface DeviceInfo {
  id: string;
  /** Iz user agenta, npr. „iPhone · Safari". */
  name: string;
  createdAt: string;
  lastSeenAt: string;
  /** Uređaj sa kog stiže zahtev. */
  current: boolean;
}

/** `GET /api/account/devices`. */
export interface DevicesResponse {
  devices: DeviceInfo[];
  maxDevices: number;
}

export type RefundBlockReason = "not_paid" | "expired" | "pdf_downloaded" | "too_many_days";

export interface RefundEligibility {
  eligible: boolean;
  reasons: RefundBlockReason[];
  daysOpened: number;
  maxDaysOpened: number;
  pdfDownloads: number;
  /** ISO: kraj garancije. */
  guaranteeEndsAt: string;
}

/** Kupovina u adminu, sa pravilom za povraćaj. */
export interface AdminPurchase {
  id: string;
  tripId: string;
  tripTitle: string;
  userId: string;
  email: string | null;
  status: PurchaseStatus;
  createdAt: string;
  amountCents: number;
  providerOrderId: string | null;
  daysOpened: number[];
  pdfDownloads: number;
  refund: RefundEligibility;
  /** Nalog je trenutno zaključan ili označen zbog deljenja. */
  flagged: boolean;
}

export interface AdminLock {
  id: string;
  userId: string;
  email: string | null;
  reason: LockReason;
  details: string | null;
  createdAt: string;
  expiresAt: string;
  unlockedAt: string | null;
  active: boolean;
}

/** `POST /api/admin/fingerprint`: ko je kupac čiji je tekst procureo. */
export interface FingerprintResult {
  /** Pronađeni otisci (hex), najčešći prvi. */
  marks: string[];
  matches: { userId: string; email: string | null; occurrences: number }[];
}

// ───────────────────────── Admin (`/api/admin/**`, samo ADMIN_EMAILS) ─────────────────────────

/** Putovanje kako ga vidi admin (uključujući neobjavljena). */
export interface AdminTrip extends Trip {
  published: boolean;
}

/** Telo za `POST /api/admin/trips` (sve osim `id`); `PATCH` prima bilo koji podskup. */
export type AdminTripInput = Omit<AdminTrip, "id" | "currency"> & { currency?: Currency };

type WithoutId<T> = Omit<T, "id"> & { id?: string };

/** Materijali kako ih admin čita i šalje (`PUT` menja sve odjednom). */
export interface AdminMaterials {
  previewDay: number | null;
  mapsUrl: string | null;
  /** Putanja PDF-a u privatnom Supabase Storage bucket-u `materials`, npr. `rosa-khutor/blueprint.pdf`. */
  pdfPath: string | null;
  isExample: boolean;
  days: WithoutId<TripDay>[];
  places: WithoutId<TripPlace>[];
  videos: WithoutId<TripVideo>[];
  budget: WithoutId<TripBudgetItem>[];
  packing: WithoutId<TripPackingItem>[];
}

export interface AdminStatus {
  /** Trenutni korisnik je admin (email u ADMIN_EMAILS; u demo-u bez ADMIN_EMAILS svaki prijavljen). */
  isAdmin: boolean;
  /** `supabase` = prava baza; `demo-memory` = izmene samo u memoriji servera; `read-only` = nema service role ključa. */
  mode: "supabase" | "demo-memory" | "read-only";
  writable: boolean;
  /** Poruka za prikaz u admin UI (srpski). */
  message: string;
}

export * from "./merch";
