// Merch: izlog za partnersku firmu (docs/merch.md). Ugovor: docs/api-contract.md, odeljak „Merch".
// Partner je prodavac: proizvodi, pakuje, fiskalizuje i naplaćuje. Novac za merch ne prolazi kroz nas.

/** Merch se naplaćuje u Srbiji (pouzećem / partnerov link / uplata na račun), pa je u dinarima. */
export type MerchCurrency = "RSD";

/** `cod` pouzećem · `partner_link` link za plaćanje od partnera · `bank_ips` uplata na račun / IPS. */
export type MerchPaymentMethod = "cod" | "partner_link" | "bank_ips";
export const MERCH_PAYMENT_METHODS: readonly MerchPaymentMethod[] = ["cod", "partner_link", "bank_ips"];

export type MerchOrderStatus =
  | "new" // Nova
  | "confirmed" // Potvrđena
  | "awaiting_payment" // Čeka uplatu
  | "in_production" // U izradi
  | "shipped" // Poslata (+ broj pošiljke i kurir)
  | "delivered" // Isporučena
  | "cancelled" // Otkazana
  | "returned"; // Vraćena
export const MERCH_ORDER_STATUSES: readonly MerchOrderStatus[] = [
  "new",
  "confirmed",
  "awaiting_payment",
  "in_production",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

export interface MerchColor {
  /** Ključ boje u varijantama i slikama, npr. `crna`. */
  key: string;
  /** Naziv za prikaz, npr. „Crna". */
  label: string;
  /** Boja kruga, `#RRGGBB`. */
  hex: string;
}

export interface MerchVariant {
  id: string;
  sku: string;
  /** `MerchColor.key` ili `null` (proizvod bez boja). */
  color: string | null;
  /** Veličina (`S`, `M`, …) ili `null` (proizvod bez veličina). */
  size: string | null;
  /** Komada na stanju; `null` kad je `madeToOrder`. */
  stock: number | null;
  /** Izrađuje se po porudžbini (nema zaliha, uvek dostupno). */
  madeToOrder: boolean;
  /** Cena varijante ako se razlikuje od cene proizvoda (npr. XXL). */
  priceCents: number | null;
  active: boolean;
}

export interface MerchImage {
  url: string;
  alt: string;
  /** Slika za određenu boju (`MerchColor.key`), ili `null` za sve boje. */
  color: string | null;
}

/** Tabela veličina, sve mere u cm. */
export interface MerchSizeChart {
  /** Nazivi mera, npr. ["Širina", "Dužina", "Rukav"]. */
  columns: string[];
  rows: { size: string; values: number[] }[];
  /** Napomena ispod tabele, npr. „Mereno na ravnoj površini.". */
  note: string | null;
}

export interface MerchProduct {
  id: string;
  slug: string;
  name: string;
  /** 1–3 rečenice. */
  description: string;
  /** Detalji (materijal, štampa, održavanje), po jedna stavka. */
  details: string[];
  /** Osnovna cena u para (1/100 RSD). */
  priceCents: number;
  currency: MerchCurrency;
  colors: MerchColor[];
  /** Redosled veličina za prikaz (prazno = bez veličina). */
  sizes: string[];
  variants: MerchVariant[];
  images: MerchImage[];
  sizeChart: MerchSizeChart | null;
  active: boolean;
  /** Primer proizvod (demo seed): prikaži oznaku „Primer". */
  isExample: boolean;
  sortOrder: number;
  updatedAt: string;
}

/** Varijanta je dostupna: aktivna i (izrada po porudžbini ili ima na stanju). */
export type MerchAvailability = "in_stock" | "made_to_order" | "sold_out";

export interface MerchCompany {
  /** Naziv za prikaz, npr. „Primer Partner d.o.o.". */
  name: string;
  pib: string;
  mb: string;
  address: string;
  email: string;
  phone: string;
}

export interface MerchBankDetails {
  recipient: string;
  /** Broj računa, npr. `160-0000000000000-00`. */
  account: string;
  bankName: string;
}

export interface MerchDeliverySettings {
  priceCents: number;
  /** Besplatna isporuka od ovog iznosa porudžbine; `null` = nikad. */
  freeOverCents: number | null;
  daysMin: number;
  daysMax: number;
  /** Podrazumevani kurir, npr. „Post Express". */
  courier: string;
}

/** Javni deo podešavanja partnera (prikaz kupcu: proizvod, korpa, porudžbina, mejlovi). */
export interface MerchPartnerPublic {
  company: MerchCompany;
  paymentMethods: MerchPaymentMethod[];
  /** Samo kad je `bank_ips` uključen. */
  bank: MerchBankDetails | null;
  delivery: MerchDeliverySettings;
  /** Rok izrade za proizvode „po porudžbini" (radni dani). */
  production: { daysMin: number; daysMax: number };
  /** Povraćaj u jednoj rečenici (stranica proizvoda, korpa). */
  returnsSummary: string;
  /** Uslovi partnera (pun tekst, prikazuje se na /merch/uslovi i u porudžbini). */
  termsText: string;
  /** Demo partner („Primer Partner d.o.o."). */
  isExample: boolean;
}

/** Podešavanja za konzolu: javni deo + obaveštenja i webhook (tajne se nikad ne vraćaju). */
export interface MerchPartnerSettingsView extends MerchPartnerPublic {
  notifications: {
    /** Kome ide mejl o novoj porudžbini; `null` = prvi iz `PARTNER_EMAILS`. */
    email: string | null;
    telegramChatId: string | null;
    telegramTokenSet: boolean;
  };
  webhook: { url: string | null; secretSet: boolean };
  /** Banka se čuva i kad `bank_ips` nije uključen. */
  bankDraft: MerchBankDetails | null;
  updatedAt: string;
}

/** `PUT /api/partner/settings`. Polja koja nisu poslata ostaju ista. */
export interface MerchPartnerSettingsInput {
  company?: MerchCompany;
  paymentMethods?: MerchPaymentMethod[];
  bank?: MerchBankDetails | null;
  delivery?: MerchDeliverySettings;
  production?: { daysMin: number; daysMax: number };
  returnsSummary?: string;
  termsText?: string;
  notifications?: {
    email?: string | null;
    telegramChatId?: string | null;
    /** Nov token; `""` ili `null` briše, izostavljeno = ne menja. */
    telegramBotToken?: string | null;
  };
  webhook?: {
    url?: string | null;
    /** `true` = napravi novu tajnu; vraća se jednom u `webhookSecret`. */
    rotateSecret?: boolean;
  };
}

export interface MerchPartnerSettingsResponse {
  settings: MerchPartnerSettingsView;
  /** Samo posle `webhook.rotateSecret: true`: prikaži jednom. */
  webhookSecret?: string;
}

// ───────────────────────── korpa i porudžbina ─────────────────────────

export interface MerchCartLine {
  variantId: string;
  quantity: number;
}

export interface MerchQuoteRequest {
  items: MerchCartLine[];
}

export type MerchLineIssue = "not_found" | "sold_out" | "quantity_reduced";

export interface MerchQuoteLine {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  colorLabel: string | null;
  size: string | null;
  imageUrl: string | null;
  unitPriceCents: number;
  /** Količina posle provere zaliha (može biti manja od tražene). */
  quantity: number;
  requestedQuantity: number;
  /** Najviše što može da se poruči (zalihe ili 10). */
  maxQuantity: number;
  lineTotalCents: number;
  availability: MerchAvailability;
  issue: MerchLineIssue | null;
}

export interface MerchQuote {
  lines: MerchQuoteLine[];
  subtotalCents: number;
  deliveryCents: number;
  totalCents: number;
  currency: MerchCurrency;
  /** Nijedna stavka nema problem i korpa nije prazna. */
  ok: boolean;
  /** Ima stavki „po porudžbini": isporuka kasni za rok izrade. */
  hasMadeToOrder: boolean;
  /** Procena isporuke u radnim danima (uključuje izradu ako treba). */
  deliveryDays: { min: number; max: number };
  partner: MerchPartnerPublic;
}

export interface MerchCustomer {
  name: string;
  phone: string;
  email: string | null;
  address: string;
  city: string;
  postalCode: string;
  note: string | null;
}

export interface MerchOrderRequest {
  items: MerchCartLine[];
  customer: MerchCustomer;
  paymentMethod: MerchPaymentMethod;
  /** Mora biti `true`. */
  acceptTerms: boolean;
  /** Ukupno koje je kupac video (para). Ako se razlikuje od serverskog → 409 `cart_changed`. */
  expectedTotalCents?: number;
  /** Zamka za botove: mora biti prazno. */
  website?: string;
}

export interface MerchOrderItem {
  id: string;
  productId: string;
  variantId: string;
  productName: string;
  sku: string;
  colorLabel: string | null;
  size: string | null;
  imageUrl: string | null;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  madeToOrder: boolean;
}

export type MerchEventActor = "buyer" | "partner" | "admin" | "api" | "system";

export interface MerchOrderEvent {
  id: string;
  status: MerchOrderStatus;
  note: string | null;
  actor: MerchEventActor;
  createdAt: string;
}

/** Puna porudžbina (partner, admin, API). */
export interface MerchOrder {
  id: string;
  /** Broj za kupca i partnera, npr. `M-1001`. */
  number: string;
  status: MerchOrderStatus;
  customer: MerchCustomer;
  items: MerchOrderItem[];
  subtotalCents: number;
  deliveryCents: number;
  totalCents: number;
  currency: MerchCurrency;
  paymentMethod: MerchPaymentMethod;
  /** Link za plaćanje koji je partner ubacio. */
  paymentLink: string | null;
  trackingNumber: string | null;
  courier: string | null;
  events: MerchOrderEvent[];
  createdAt: string;
  updatedAt: string;
}

/** Porudžbina za kupca (`/merch/porudzbina/[id]?t=`): bez internih beleški. */
export interface MerchOrderPublic {
  id: string;
  number: string;
  status: MerchOrderStatus;
  customer: Pick<MerchCustomer, "name" | "city" | "address" | "postalCode" | "phone" | "email">;
  items: MerchOrderItem[];
  subtotalCents: number;
  deliveryCents: number;
  totalCents: number;
  currency: MerchCurrency;
  paymentMethod: MerchPaymentMethod;
  paymentLink: string | null;
  trackingNumber: string | null;
  courier: string | null;
  /** Istorija statusa (najstarija prva), bez beleški partnera. */
  timeline: { status: MerchOrderStatus; at: string }[];
  createdAt: string;
  deliveryDays: { min: number; max: number };
  partner: MerchPartnerPublic;
}

export interface MerchOrderCreated {
  order: MerchOrderPublic;
  /** Potpisan token za stranicu statusa (stoji i u mejlu). */
  token: string;
  /** Relativna putanja: `/merch/porudzbina/<id>?t=<token>`. */
  statusPath: string;
}

// ───────────────────────── partnerska konzola ─────────────────────────

export type MerchRole = "partner" | "admin";

export interface PartnerStatus {
  /** `partner` (PARTNER_EMAILS; u demo-u i test nalog) menja; `admin` samo čita + pregled prodaje. */
  role: MerchRole | null;
  writable: boolean;
  email: string | null;
  mode: "supabase" | "demo-memory" | "read-only";
  message: string;
}

export interface MerchOrderSummary {
  id: string;
  number: string;
  status: MerchOrderStatus;
  customerName: string;
  city: string;
  phone: string;
  totalCents: number;
  currency: MerchCurrency;
  itemsCount: number;
  paymentMethod: MerchPaymentMethod;
  createdAt: string;
}

export interface PartnerOrdersResponse {
  orders: MerchOrderSummary[];
  /** Broj porudžbina po statusu (bez filtera). */
  counts: Record<MerchOrderStatus, number>;
}

/** `PATCH` porudžbine (konzola i API). */
export interface MerchOrderUpdate {
  status?: MerchOrderStatus;
  trackingNumber?: string | null;
  courier?: string | null;
  paymentLink?: string | null;
  /** Interna beleška uz promenu statusa (ne vidi je kupac). */
  note?: string | null;
}

export type MerchProductInput = Omit<MerchProduct, "id" | "updatedAt" | "isExample" | "variants"> & {
  /** Varijante bez `id` su nove; postojeće se šalju sa `id`. */
  variants: (Omit<MerchVariant, "id"> & { id?: string })[];
};

export interface MerchApiKey {
  id: string;
  name: string;
  /** Prvih 12 znakova ključa, za prepoznavanje (`iap_3f9a2c…`). */
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

export interface MerchApiKeyCreated {
  key: MerchApiKey;
  /** Ceo ključ: prikazuje se samo jednom. */
  secret: string;
}

export interface MerchApiLogEntry {
  id: string;
  keyPrefix: string | null;
  method: string;
  path: string;
  status: number;
  createdAt: string;
}

export interface PartnerKeysResponse {
  keys: MerchApiKey[];
  log: MerchApiLogEntry[];
}

export interface MerchSalesOverview {
  orders: number;
  /** Bez otkazanih i vraćenih. */
  revenueCents: number;
  averageOrderCents: number;
  last30Days: { orders: number; revenueCents: number };
  byStatus: Record<MerchOrderStatus, number>;
  topProducts: { productId: string; name: string; quantity: number; revenueCents: number }[];
  currency: MerchCurrency;
}

/** Telo webhook-a ka partneru (`X-IA-Event`: `order.created` | `order.cancelled`). */
export interface MerchWebhookPayload {
  id: string;
  type: "order.created" | "order.cancelled";
  createdAt: string;
  data: { order: MerchOrder };
}
