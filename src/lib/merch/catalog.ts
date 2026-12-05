import type {
  MerchAvailability,
  MerchPartnerPublic,
  MerchPartnerSettingsView,
  MerchProduct,
  MerchVariant,
} from "@/types";
import { merchStore, type StoredMerchSettings } from "./store";

/** Najviše komada jedne varijante u porudžbini. */
export const MAX_QTY_PER_LINE = 10;
/** Najviše različitih stavki u korpi. */
export const MAX_LINES = 20;

export function variantAvailability(v: MerchVariant): MerchAvailability {
  if (!v.active) return "sold_out";
  if (v.madeToOrder) return "made_to_order";
  return (v.stock ?? 0) > 0 ? "in_stock" : "sold_out";
}

export const variantAvailable = (v: MerchVariant) => variantAvailability(v) !== "sold_out";

/** Najviše što kupac može da poruči od varijante. */
export function variantMaxQuantity(v: MerchVariant): number {
  const a = variantAvailability(v);
  if (a === "sold_out") return 0;
  if (a === "made_to_order") return MAX_QTY_PER_LINE;
  return Math.min(MAX_QTY_PER_LINE, v.stock ?? 0);
}

/** Cena varijante (para): sopstvena ili cena proizvoda. */
export const variantPrice = (p: Pick<MerchProduct, "priceCents">, v: Pick<MerchVariant, "priceCents">) =>
  v.priceCents ?? p.priceCents;

/** Rasprodat: nijedna aktivna varijanta nije dostupna. */
export const productSoldOut = (p: MerchProduct) => !p.variants.some(variantAvailable);

/** Najniža cena među dostupnim varijantama (za karticu); ako je rasprodat, osnovna cena. */
export function productFromPrice(p: MerchProduct): { cents: number; varies: boolean } {
  const prices = p.variants.filter((v) => v.active).map((v) => variantPrice(p, v));
  if (!prices.length) return { cents: p.priceCents, varies: false };
  const min = Math.min(...prices);
  return { cents: min, varies: prices.some((c) => c !== min) };
}

/** Slika za boju (ili prva opšta / prva uopšte). */
export function productImageFor(p: MerchProduct, color: string | null): string | null {
  return (
    (color && p.images.find((i) => i.color === color)?.url) || p.images.find((i) => i.color === null)?.url || p.images[0]?.url || null
  );
}

export function toPartnerPublic(s: StoredMerchSettings): MerchPartnerPublic {
  return {
    company: s.company,
    paymentMethods: s.paymentMethods,
    bank: s.paymentMethods.includes("bank_ips") ? s.bank : null,
    delivery: s.delivery,
    production: s.production,
    returnsSummary: s.returnsSummary,
    termsText: s.termsText,
    isExample: s.isExample,
  };
}

export function toSettingsView(s: StoredMerchSettings): MerchPartnerSettingsView {
  return {
    ...toPartnerPublic(s),
    notifications: {
      email: s.notifications.email,
      telegramChatId: s.notifications.telegramChatId,
      telegramTokenSet: Boolean(s.notifications.telegramBotToken),
    },
    webhook: { url: s.webhook.url, secretSet: Boolean(s.webhook.secret) },
    bankDraft: s.bank,
    updatedAt: s.updatedAt,
  };
}

// ───────────── funkcije za server komponente (docs/api-contract.md) ─────────────

/** Aktivni proizvodi, po `sortOrder` (ISR stranice `/merch`). */
export async function getActiveProducts(): Promise<MerchProduct[]> {
  return merchStore().listProducts();
}

/** Aktivan proizvod po slug-u ili `null`. */
export async function getProductBySlug(slug: string): Promise<MerchProduct | null> {
  return (await getActiveProducts()).find((p) => p.slug === slug) ?? null;
}

/** Javni podaci partnera (naziv firme, isporuka, plaćanje, uslovi). */
export async function getPartnerPublic(): Promise<MerchPartnerPublic> {
  return toPartnerPublic(await merchStore().getSettings());
}
