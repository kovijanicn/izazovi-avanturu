// Deljeni tipovi između frontend-a i backend-a. Vlasnik: backend (vidi docs/api-contract.md).

export type Currency = "EUR";

export type TripStatIcon =
  | "distance"
  | "altitude"
  | "temperature"
  | "budget"
  | "days"
  | "countries"
  | "snow";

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
    | "invalid_code";
}

export type EmailKind = "purchase_confirmation" | "magic_link" | "refund";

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

export interface TripVideo {
  id: string;
  title: string;
  provider: "youtube" | "vimeo";
  /** YouTube/Vimeo id (ne ceo URL). */
  videoId: string;
  durationSec: number;
  chapters: VideoChapter[];
  dayNumber: number | null;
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
