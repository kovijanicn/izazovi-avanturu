"use client";

import Image from "next/image";
import Link from "next/link";
import type { MerchProduct } from "@/types";
import { partner as t } from "@/i18n/sr-merch";
import { formatPrice } from "@/lib/pricing";
import { ChevronRightIcon } from "@/components/ui/icons";
import { btnPrimary } from "@/components/ui/button";
import { useLoad } from "./api";
import { LoadError, usePartnerStatus } from "./PartnerShell";

/** Lista proizvoda (i skrivenih): zalihe ukupno, broj varijanti, vidljivost. */
export function PartnerProducts() {
  const status = usePartnerStatus();
  const [list, , reload] = useLoad<MerchProduct[]>("/api/partner/products");
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="px-1 text-t2 font-semibold md:text-d2">{t.nav.products}</h1>
        {status.writable && (
          <Link href="/partner/proizvodi/novi" className={btnPrimary}>
            {t.products.new}
          </Link>
        )}
      </div>
      <div className="mt-6">
        {list === null && <div role="status" aria-label={t.loading} className="panel h-80" />}
        {list === "error" && <LoadError onRetry={reload} />}
        {Array.isArray(list) && list.length === 0 && <p className="panel p-6 text-t4">{t.products.empty}</p>}
        {Array.isArray(list) && list.length > 0 && (
          <ul className="panel divide-y divide-hairline px-2 md:px-3">
            {list.map((p) => {
              const stock = p.variants.reduce((s, v) => s + (v.active && !v.madeToOrder ? (v.stock ?? 0) : 0), 0);
              const mto = p.variants.some((v) => v.active && v.madeToOrder);
              return (
                <li key={p.id}>
                  <Link
                    href={`/partner/proizvodi/${p.id}`}
                    aria-label={t.products.edit(p.name)}
                    className="flex items-center gap-4 rounded-[var(--radius-inner)] px-2 py-3 transition-colors hover:bg-fill md:px-3"
                  >
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-[var(--radius-control)] bg-fill">
                      {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="56px" className="object-cover" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-t4 font-semibold">{p.name}</span>
                      <span className="block truncate text-t6 text-ink-2">
                        {p.active ? t.products.active : t.products.hidden} · {t.products.variants(p.variants.length)} ·{" "}
                        {mto && stock === 0 ? merchMto : t.products.stock(stock)}
                      </span>
                    </span>
                    <span className="shrink-0 text-t5 tabular-nums">{formatPrice(p.priceCents, "RSD")}</span>
                    <ChevronRightIcon className="size-5 shrink-0 text-ink-2" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}

const merchMto = t.products.variant.mto;
