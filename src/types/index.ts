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
    | "already_owned"
    | "checkout_failed"
    | "invalid_signature"
    | "invalid_json"
    | "webhook_error"
    | "store_failed"
    | "account_failed"
    | "rate_limited"
    | "email_failed";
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

export interface MagicLinkResponse {
  ok: true;
}
