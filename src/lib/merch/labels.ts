import type { MerchOrderStatus, MerchPaymentMethod } from "@/types";
import { formatPrice } from "@/lib/pricing";

/** Nazivi za mejlove, CSV i Telegram (UI koristi `sr.merch`, iste reči). */
export const STATUS_LABEL: Record<MerchOrderStatus, string> = {
  new: "Nova",
  confirmed: "Potvrđena",
  awaiting_payment: "Čeka uplatu",
  in_production: "U izradi",
  shipped: "Poslata",
  delivered: "Isporučena",
  cancelled: "Otkazana",
  returned: "Vraćena",
};

export const PAYMENT_LABEL: Record<MerchPaymentMethod, string> = {
  cod: "Pouzećem",
  partner_link: "Link za plaćanje od prodavca",
  bank_ips: "Uplata na račun / IPS",
};

/** Dinari: 249000 → "2.490 RSD" (sr-RS, bez decimala kad su cele). */
export const formatRsd = (cents: number) => formatPrice(cents, "RSD");
