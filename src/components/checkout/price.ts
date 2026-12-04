import type { Trip } from "@/types";
import { formatPrice, getEffectivePrice } from "@/lib/pricing";
import type { PriceInfo } from "./types";

const dateFmt = new Intl.DateTimeFormat("sr-Latn-RS", { day: "numeric", month: "numeric", year: "numeric" });

/** Formatirana cena za prikaz (server). */
export function priceInfo(trip: Trip, now = new Date()): PriceInfo {
  const p = getEffectivePrice(trip, now);
  return {
    current: formatPrice(p.cents, p.currency),
    original: p.originalCents !== null ? formatPrice(p.originalCents, p.currency) : null,
    onSale: p.onSale,
    saleEnds: p.onSale && trip.saleEndsAt ? dateFmt.format(new Date(trip.saleEndsAt)) : null,
  };
}
