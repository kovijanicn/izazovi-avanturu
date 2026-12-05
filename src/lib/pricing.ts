import type { Currency, EffectivePrice, Trip } from "@/types";

type PricedTrip = Pick<Trip, "priceCents" | "salePriceCents" | "saleEndsAt" | "currency">;

/**
 * Trenutna cena blueprinta. Akcija važi ako postoji `salePriceCents` manji od regularne cene
 * i `saleEndsAt` je u budućnosti (ili nije postavljen).
 */
export function getEffectivePrice(trip: PricedTrip, now: Date = new Date()): EffectivePrice {
  const sale = trip.salePriceCents;
  const endsAt = trip.saleEndsAt ? Date.parse(trip.saleEndsAt) : null;
  const saleActive =
    sale !== null &&
    sale >= 0 &&
    sale < trip.priceCents &&
    (endsAt === null || (!Number.isNaN(endsAt) && endsAt > now.getTime()));

  if (saleActive) {
    return { cents: sale, originalCents: trip.priceCents, onSale: true, currency: trip.currency };
  }
  return { cents: trip.priceCents, originalCents: null, onSale: false, currency: trip.currency };
}

/** Formatira centove u srpskom formatu, npr. 240000 → "2.400 €", 2950 → "29,50 €" (pre € je NBSP, U+00A0). */
export function formatPrice(cents: number, currency: Currency | "RSD" = "EUR"): string {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat("sr-RS", {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}

/** Koliko puta je samostalno jeftinije od agencije (zaokruženo na ceo broj, min 1). */
export function savingsFactor(trip: Pick<Trip, "agencyPriceCents" | "diyBudgetCents">): number {
  if (trip.diyBudgetCents <= 0) return 1;
  return Math.max(1, Math.round(trip.agencyPriceCents / trip.diyBudgetCents));
}

/** Umanjenje cene kodom: procenat (zaokruženo na cent) ili fiksni iznos; cena nikad ispod 0. */
export function applyDiscount(
  cents: number,
  discount: { percentOff: number | null; amountOffCents: number | null } | null,
): { totalCents: number; savedCents: number } {
  if (!discount) return { totalCents: cents, savedCents: 0 };
  const off =
    discount.percentOff !== null
      ? Math.round((cents * Math.min(100, Math.max(0, discount.percentOff))) / 100)
      : Math.max(0, discount.amountOffCents ?? 0);
  const saved = Math.min(cents, off);
  return { totalCents: cents - saved, savedCents: saved };
}
