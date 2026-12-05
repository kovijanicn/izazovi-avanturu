import type { MerchOrderStatus } from "@/types";

/**
 * Dozvoljeni prelazi statusa porudžbine. Partner vodi porudžbinu napred; „Otkazana" i „Vraćena" su kraj.
 * Isti status nije prelaz (izmena broja pošiljke/linka bez promene statusa ide bez događaja).
 */
export const STATUS_TRANSITIONS: Record<MerchOrderStatus, readonly MerchOrderStatus[]> = {
  new: ["confirmed", "awaiting_payment", "in_production", "shipped", "cancelled"],
  confirmed: ["awaiting_payment", "in_production", "shipped", "cancelled"],
  awaiting_payment: ["confirmed", "in_production", "shipped", "cancelled"],
  in_production: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

export function canTransition(from: MerchOrderStatus, to: MerchOrderStatus): boolean {
  return STATUS_TRANSITIONS[from].includes(to);
}

/** „Poslata" traži broj pošiljke i kurira. */
export const requiresTracking = (s: MerchOrderStatus) => s === "shipped";

/** Otkazivanje vraća zalihe (vraćena roba se ne vraća automatski: partner je prvo pregleda). */
export const restocksOn = (s: MerchOrderStatus) => s === "cancelled";

/** Završeni statusi (više se ne menjaju). */
export const isFinal = (s: MerchOrderStatus) => STATUS_TRANSITIONS[s].length === 0;

/** Redosled za vremensku liniju kupca (glavni tok). */
export const TIMELINE_STEPS: readonly MerchOrderStatus[] = ["new", "confirmed", "in_production", "shipped", "delivered"];
