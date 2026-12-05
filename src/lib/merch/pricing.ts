import type { MerchCartLine, MerchProduct, MerchQuote, MerchQuoteLine, MerchVariant } from "@/types";
import { productImageFor, variantAvailability, variantMaxQuantity, variantPrice } from "./availability";
import { toPartnerPublic } from "./catalog";
import type { StoredMerchSettings } from "./store";

/** Spaja iste varijante i odbacuje nule (klijent može poslati duplikate). */
export function normalizeCart(items: MerchCartLine[]): MerchCartLine[] {
  const map = new Map<string, number>();
  for (const it of items) {
    if (it.quantity > 0) map.set(it.variantId, (map.get(it.variantId) ?? 0) + it.quantity);
  }
  return [...map].map(([variantId, quantity]) => ({ variantId, quantity }));
}

/** Cena isporuke: besplatna od `freeOverCents`, inače cena partnera; prazna korpa = 0. */
export function deliveryPrice(subtotalCents: number, delivery: StoredMerchSettings["delivery"]): number {
  if (subtotalCents <= 0) return 0;
  if (delivery.freeOverCents !== null && subtotalCents >= delivery.freeOverCents) return 0;
  return delivery.priceCents;
}

/**
 * Obračun korpe na serveru. Cene i zalihe uvek iz skladišta, nikad od klijenta.
 * Stavka koja ne postoji ili je rasprodata ide sa količinom 0 i `issue`; previše komada se smanjuje.
 */
export function buildQuote(items: MerchCartLine[], products: MerchProduct[], settings: StoredMerchSettings): MerchQuote {
  const byVariant = new Map<string, { p: MerchProduct; v: MerchVariant }>();
  for (const p of products) for (const v of p.variants) byVariant.set(v.id, { p, v });

  const lines: MerchQuoteLine[] = [];
  for (const it of normalizeCart(items)) {
    const hit = byVariant.get(it.variantId);
    if (!hit || !hit.p.active) {
      lines.push({
        variantId: it.variantId,
        productId: hit?.p.id ?? "",
        slug: hit?.p.slug ?? "",
        name: hit?.p.name ?? "",
        colorLabel: null,
        size: null,
        imageUrl: null,
        unitPriceCents: 0,
        quantity: 0,
        requestedQuantity: it.quantity,
        maxQuantity: 0,
        lineTotalCents: 0,
        availability: "sold_out",
        issue: "not_found",
      });
      continue;
    }
    const { p, v } = hit;
    const availability = variantAvailability(v);
    const max = variantMaxQuantity(v);
    const quantity = Math.min(it.quantity, max);
    const unit = variantPrice(p, v);
    lines.push({
      variantId: v.id,
      productId: p.id,
      slug: p.slug,
      name: p.name,
      colorLabel: p.colors.find((c) => c.key === v.color)?.label ?? null,
      size: v.size,
      imageUrl: productImageFor(p, v.color),
      unitPriceCents: unit,
      quantity,
      requestedQuantity: it.quantity,
      maxQuantity: max,
      lineTotalCents: unit * quantity,
      availability,
      issue: availability === "sold_out" ? "sold_out" : quantity < it.quantity ? "quantity_reduced" : null,
    });
  }

  const subtotalCents = lines.reduce((s, l) => s + l.lineTotalCents, 0);
  const deliveryCents = deliveryPrice(subtotalCents, settings.delivery);
  const hasMadeToOrder = lines.some((l) => l.quantity > 0 && l.availability === "made_to_order");
  const extra = hasMadeToOrder ? settings.production : { daysMin: 0, daysMax: 0 };
  return {
    lines,
    subtotalCents,
    deliveryCents,
    totalCents: subtotalCents + deliveryCents,
    currency: "RSD",
    ok: lines.length > 0 && lines.every((l) => l.issue === null),
    hasMadeToOrder,
    deliveryDays: { min: settings.delivery.daysMin + extra.daysMin, max: settings.delivery.daysMax + extra.daysMax },
    partner: toPartnerPublic(settings),
  };
}
