import type { Trip } from "@/types";
import { formatPrice, getEffectivePrice } from "@/lib/pricing";
import { formatDateLong } from "@/components/ui/format";
import type { PriceInfo } from "./types";


/** Formatirana cena za prikaz (server). */
export function priceInfo(trip: Trip, now = new Date()): PriceInfo {
  const p = getEffectivePrice(trip, now);
  return {
    current: formatPrice(p.cents, p.currency),
    original: p.originalCents !== null ? formatPrice(p.originalCents, p.currency) : null,
    onSale: p.onSale,
    saleEnds: p.onSale && trip.saleEndsAt ? formatDateLong(trip.saleEndsAt) : null,
    saleEndsShort: p.onSale && trip.saleEndsAt ? formatDateLong(trip.saleEndsAt, false) : null,
  };
}
