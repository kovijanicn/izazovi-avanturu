"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { MerchQuoteLine } from "@/types";
import { merch } from "@/i18n/sr-merch";
import { formatPrice } from "@/lib/pricing";
import { btnPrimary, btnSecondary } from "@/components/ui/button";
import { PlusIcon } from "@/components/ui/icons";
import { cart, useCart } from "./cart";
import { BagIcon, MinusIcon } from "./icons";
import { Summary } from "./Summary";
import { useQuote } from "./useQuote";

const c = merch.cart;
const rsd = (v: number) => formatPrice(v, "RSD");

function issueText(l: MerchQuoteLine): string | null {
  if (l.issue === "not_found") return c.issue.not_found;
  if (l.issue === "sold_out") return c.issue.sold_out;
  if (l.issue === "quantity_reduced") return c.issue.quantity_reduced(l.maxQuantity);
  return null;
}

const stepBtn =
  "grid size-11 place-items-center rounded-[var(--radius-control)] text-ink transition-colors hover:bg-fill-2 disabled:opacity-40 disabled:hover:bg-transparent";

/** Korpa (posebna stranica): stavke, količina, isporuka unapred, ukupno, „Nastavi na porudžbinu". */
export function CartView() {
  const lines = useCart();
  const [retry, setRetry] = useState(0);
  const [state] = useQuote(lines, retry);

  if (lines === null || (lines.length > 0 && state.status === "loading")) {
    return (
      <div role="status" aria-label={c.checking} className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="panel h-64" />
        <div className="panel h-56" />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto mt-16 max-w-sm text-center">
        <BagIcon className="mx-auto size-8 text-ink-2" />
        <p className="mt-4 text-t4">{c.empty}</p>
        <Link href="/merch" className={`${btnSecondary} mt-6`}>
          {c.emptyCta}
        </Link>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="panel mt-8 p-6">
        <p role="alert" className="text-t4">
          {c.error}
        </p>
        <button type="button" onClick={() => setRetry((n) => n + 1)} className={`${btnSecondary} mt-4`}>
          {c.retry}
        </button>
      </div>
    );
  }

  if (state.status !== "ok") return null;
  const quote = state.quote;
  const blocked = !quote.ok;

  const continueBtn = (label: string) =>
    blocked ? (
      <span aria-disabled className={`${btnPrimary} pointer-events-none w-full opacity-60`}>
        {label}
      </span>
    ) : (
      <Link href="/merch/porudzbina" className={`${btnPrimary} w-full`}>
        {label}
      </Link>
    );

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      <ul className="panel divide-y divide-hairline px-4 md:px-6">
        {quote.lines.map((l) => {
          const issue = issueText(l);
          const variant = [l.colorLabel, l.size].filter(Boolean).join(" · ");
          return (
            <li key={l.variantId} className="flex gap-4 py-4">
              <Link
                href={l.slug ? `/merch/${l.slug}` : "/merch"}
                className="relative size-18 shrink-0 overflow-hidden rounded-[var(--radius-inner)] bg-fill md:size-24"
                tabIndex={-1}
                aria-hidden
              >
                {l.imageUrl && <Image src={l.imageUrl} alt="" fill sizes="96px" className="object-cover" />}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="truncate text-t4 font-semibold">{l.name || "—"}</p>
                    {variant && <p className="text-t5 text-ink-2">{variant}</p>}
                  </div>
                  <p className="shrink-0 text-t4 font-semibold tabular-nums">{rsd(l.lineTotalCents)}</p>
                </div>
                {issue && (
                  <p role="alert" className="mt-1 text-t5 text-danger">
                    {issue}
                  </p>
                )}
                <div className="mt-2 flex items-center justify-between gap-2">
                  {l.maxQuantity > 0 ? (
                    <div role="group" aria-label={c.qty} className="-ml-1 flex items-center rounded-[var(--radius-control)] bg-fill">
                      <button
                        type="button"
                        aria-label={c.less}
                        className={stepBtn}
                        onClick={() => cart.set(l.variantId, l.requestedQuantity - 1)}
                      >
                        <MinusIcon className="size-5" />
                      </button>
                      <span className="w-6 text-center text-t4 font-semibold tabular-nums" aria-live="polite">
                        {l.requestedQuantity}
                      </span>
                      <button
                        type="button"
                        aria-label={c.more}
                        className={stepBtn}
                        disabled={l.requestedQuantity >= l.maxQuantity}
                        onClick={() => cart.set(l.variantId, l.requestedQuantity + 1)}
                      >
                        <PlusIcon className="size-5" />
                      </button>
                    </div>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() => cart.remove(l.variantId)}
                    aria-label={c.removeLabel(l.name)}
                    className="flex h-11 items-center px-2 text-t5 text-ink-2 transition-colors hover:text-ink"
                  >
                    {c.remove}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <aside className="panel p-6 lg:sticky lg:top-24">
        <Summary quote={quote} />
        {blocked && (
          <p role="alert" className="mt-4 text-t5 text-danger">
            {c.fixIssues}
          </p>
        )}
        <div className="mt-6 hidden lg:block">{continueBtn(c.continue)}</div>
        <p className="mt-4 text-t6 text-ink-2">{c.seller(quote.partner.company.name)}</p>
        <p className="mt-1 text-t6 text-ink-2">{c.separate}</p>
      </aside>

      {/* Telefon/tablet: lepljiva traka sa ukupnim iznosom i dugmetom. */}
      <div className="bar fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t border-hairline px-4 pt-3 pb-[calc(var(--safe-bottom)+12px)] lg:hidden">
        <div className="min-w-0">
          <p className="text-t3 font-semibold tabular-nums">{rsd(quote.totalCents)}</p>
          <p className="text-t6 text-ink-2">{c.total}</p>
        </div>
        <div className="shrink-0">{continueBtn(c.continueShort)}</div>
      </div>
    </div>
  );
}
