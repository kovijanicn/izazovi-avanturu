import { track as vercelTrack } from "@vercel/analytics";

/**
 * Prilagođeni događaji (Vercel Web Analytics, bez kolačića).
 * Imena su fiksna, da se izveštaji ne raspadnu na varijante.
 */
export type AnalyticsEvent = "trip_open" | "buy_click" | "checkout_start" | "purchase_success";

type Props = Record<string, string | number | boolean | null>;

export function track(event: AnalyticsEvent, props?: Props) {
  try {
    vercelTrack(event, props);
  } catch {
    // Analitika nikad ne sme da obori interfejs.
  }
}
