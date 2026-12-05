import type { MerchQuote } from "@/types";
import { merch } from "@/i18n/sr-merch";
import { formatPrice } from "@/lib/pricing";

const c = merch.cart;
const rsd = (v: number) => formatPrice(v, "RSD");

/** Zbir: proizvodi, isporuka (cena i rok unapred), ukupno. */
export function Summary({ quote }: { quote: MerchQuote }) {
  const d = quote.partner.delivery;
  return (
    <dl className="space-y-2 text-t5 tabular-nums">
      <div className="flex justify-between gap-4">
        <dt className="text-ink-2">{c.subtotal}</dt>
        <dd>{rsd(quote.subtotalCents)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-ink-2">{c.delivery}</dt>
        <dd>{quote.deliveryCents === 0 ? c.deliveryFree : rsd(quote.deliveryCents)}</dd>
      </div>
      <p className="text-t6 text-ink-2">
        {c.deliveryEta(quote.deliveryDays.min, quote.deliveryDays.max)}
        {d.freeOverCents !== null && quote.deliveryCents > 0 && ` ${c.deliveryFreeOver(rsd(d.freeOverCents))}`}
      </p>
      <div className="flex items-baseline justify-between gap-4 border-t border-hairline pt-4">
        <dt className="text-t4 font-semibold">{c.total}</dt>
        <dd className="text-t3 font-semibold">{rsd(quote.totalCents)}</dd>
      </div>
    </dl>
  );
}
