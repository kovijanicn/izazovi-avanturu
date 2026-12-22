"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { MerchOrderStatus, PartnerOrdersResponse } from "@/types";
import { MERCH_ORDER_STATUSES } from "@/types";
import { partner as t, merch } from "@/i18n/sr-merch";
import { formatPrice } from "@/lib/pricing";
import { formatDateTime } from "@/components/ui/format";
import { ChevronRightIcon, DownloadIcon } from "@/components/ui/icons";
import { btnSecondary } from "@/components/ui/button";
import { inputCls } from "@/components/admin/ui";
import { SearchIcon } from "@/components/merch/icons";
import { useLoad } from "./api";
import { LoadError, StatusPill } from "./PartnerShell";

/** Porudžbine: filter po statusu (sa brojem), pretraga, CSV. Najnovije prve. */
export function PartnerOrders() {
  const [status, setStatus] = useState<MerchOrderStatus | "">("");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const id = window.setTimeout(() => setQuery(q.trim()), 250);
    return () => window.clearTimeout(id);
  }, [q]);

  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (query) params.set("q", query);
  const qs = params.toString();
  const [data, , reload] = useLoad<PartnerOrdersResponse>(`/api/partner/orders${qs ? `?${qs}` : ""}`);
  const [counts, setCounts] = useState<PartnerOrdersResponse["counts"] | null>(null);
  useEffect(() => {
    if (data && data !== "error") setCounts(data.counts);
  }, [data]);
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : null;

  const pill = (value: MerchOrderStatus | "", label: string, n: number | null) => {
    const on = status === value;
    return (
      <button
        key={value || "all"}
        type="button"
        aria-pressed={on}
        onClick={() => setStatus(value)}
        className={`flex h-10 shrink-0 items-center gap-2 rounded-[var(--radius-control)] px-4 text-t5 font-semibold transition-colors ${
          on ? "bg-ink text-bg" : "bg-fill text-ink hover:bg-fill-2"
        }`}
      >
        {label}
        {n !== null && <span className={`tabular-nums ${on ? "opacity-70" : "text-ink-2"}`}>{n}</span>}
      </button>
    );
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="px-1 text-t2 font-semibold md:text-d2">{t.nav.orders}</h1>
        <a href={`/api/partner/orders/export${qs ? `?${qs}` : ""}`} className={`${btnSecondary} h-11 px-4 text-t5`} download>
          <DownloadIcon className="size-5" />
          {t.orders.export}
        </a>
      </div>

      <div className="mt-6 flex flex-col gap-4">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-2" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.orders.search}
            aria-label={t.orders.searchLabel}
            className={`${inputCls.replace("light:bg-bg", "light:bg-elevated")} h-12 pl-12 md:max-w-[480px]`}
          />
        </div>
        <div role="group" aria-label={t.orders.filterLabel} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {pill("", t.orders.all, total)}
          {MERCH_ORDER_STATUSES.map((s) => pill(s, merch.status[s], counts?.[s] ?? null))}
        </div>
      </div>

      <div className="mt-6">
        {data === null && <div role="status" aria-label={t.loading} className="panel h-80" />}
        {data === "error" && <LoadError onRetry={reload} />}
        {data && data !== "error" && data.orders.length === 0 && (
          <p className="panel p-6 text-t4 text-ink-2">{status || query ? t.orders.emptyFilter : t.orders.empty}</p>
        )}
        {data && data !== "error" && data.orders.length > 0 && (
          <ul className="panel divide-y divide-hairline px-2 md:px-3">
            {data.orders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/partner/porudzbine/${o.id}`}
                  aria-label={t.orders.open(o.number)}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-[var(--radius-inner)] px-2 py-4 transition-colors hover:bg-fill md:grid-cols-[96px_minmax(0,1fr)_150px_130px_120px_20px] md:px-3"
                >
                  <span className="text-t5 font-semibold tabular-nums md:text-t4">{o.number}</span>
                  <span className="justify-self-end md:order-4 md:justify-self-start">
                    <StatusPill status={o.status} label={merch.status[o.status]} />
                  </span>
                  <span className="min-w-0 md:order-2">
                    <span className="block truncate text-t4 font-semibold">{o.customerName}</span>
                    <span className="block truncate text-t6 text-ink-2">
                      {o.city} · {o.phone}
                    </span>
                  </span>
                  <span className="justify-self-end text-right md:order-5">
                    <span className="block text-t4 font-semibold tabular-nums">{formatPrice(o.totalCents, "RSD")}</span>
                    <span className="block text-t6 text-ink-2">
                      {t.orders.items(o.itemsCount)} · {merch.checkout.methods[o.paymentMethod].label.split(",")[0]}
                    </span>
                  </span>
                  <span className="col-span-2 text-t6 text-ink-2 md:order-3 md:col-span-1">{formatDateTime(o.createdAt)}</span>
                  <ChevronRightIcon className="hidden size-5 text-ink-2 md:order-6 md:block" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
