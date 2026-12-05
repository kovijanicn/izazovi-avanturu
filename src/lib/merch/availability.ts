import type { MerchAvailability, MerchProduct, MerchVariant } from "@/types";

/** Čisti pomoćnici za katalog (bez skladišta): koriste ih i server i klijentske komponente. */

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
