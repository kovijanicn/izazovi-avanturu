"use client";

import type { MerchSalesOverview } from "@/types";
import { MERCH_ORDER_STATUSES } from "@/types";
import { partner as t, merch } from "@/i18n/sr-merch";
import { formatPrice } from "@/lib/pricing";
import { useLoad } from "./api";
import { LoadError } from "./PartnerShell";

const v = t.overview;
const rsd = (c: number) => formatPrice(c, "RSD");

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="panel p-6">
      <p className="text-t5 text-ink-2">{label}</p>
      <p className="mt-2 text-t2 font-semibold tabular-nums md:text-d3">{value}</p>
      {sub && <p className="mt-1 text-t6 text-ink-2">{sub}</p>}
    </div>
  );
}

/** Pregled prodaje (partner i admin): ukupno, poslednjih 30 dana, po statusu, najprodavanije. */
export function PartnerOverview() {
  const [data, , reload] = useLoad<MerchSalesOverview>("/api/partner/overview");
  if (data === null) return <div role="status" aria-label={t.loading} className="panel h-80" />;
  if (data === "error") return <LoadError onRetry={reload} />;
  const max = Math.max(1, ...Object.values(data.byStatus));
  return (
    <>
      <h1 className="px-1 text-t2 font-semibold md:text-d2">{t.nav.overview}</h1>
      <p className="mt-2 max-w-[640px] px-1 text-t5 text-ink-2">{v.note}</p>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label={v.orders} value={String(data.orders)} />
        <Stat label={v.revenue} value={rsd(data.revenueCents)} />
        <Stat label={v.average} value={rsd(data.averageOrderCents)} />
        <Stat label={v.last30} value={rsd(data.last30Days.revenueCents)} sub={`${data.last30Days.orders} ${v.orders.toLowerCase()}`} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2 lg:items-start">
        <section className="panel p-6" aria-labelledby="ov-st">
          <h2 id="ov-st" className="mb-4 text-t3 font-semibold">
            {v.byStatus}
          </h2>
          <dl className="space-y-3">
            {MERCH_ORDER_STATUSES.map((s) => (
              <div key={s} className="grid grid-cols-[120px_minmax(0,1fr)_40px] items-center gap-3">
                <dt className="text-t5">{merch.status[s]}</dt>
                <div aria-hidden className="h-2 rounded-[var(--radius-control)] bg-fill">
                  <div className="h-2 rounded-[var(--radius-control)] bg-ink" style={{ width: `${(data.byStatus[s] / max) * 100}%` }} />
                </div>
                <dd className="text-right text-t5 font-semibold tabular-nums">{data.byStatus[s]}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="panel p-6" aria-labelledby="ov-top">
          <h2 id="ov-top" className="mb-2 text-t3 font-semibold">
            {v.top}
          </h2>
          {data.topProducts.length === 0 ? (
            <p className="text-t5 text-ink-2">{v.empty}</p>
          ) : (
            <ol className="divide-y divide-hairline">
              {data.topProducts.map((p, i) => (
                <li key={p.productId} className="flex items-center gap-4 py-3">
                  <span className="w-6 text-t5 text-ink-2 tabular-nums">{i + 1}.</span>
                  <span className="min-w-0 flex-1 truncate text-t4 font-semibold">{p.name}</span>
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="block text-t5">{p.quantity} kom.</span>
                    <span className="block text-t6 text-ink-2">{rsd(p.revenueCents)}</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}
