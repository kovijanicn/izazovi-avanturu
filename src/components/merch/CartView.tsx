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
import { BottomBar } from "./BottomBar";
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
  "grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-fill-2 disabled:opacity-40 disabled:hover:bg-transparent";

/** Korpa (posebna stranica): stavke, količina, isporuka unapred, ukupno, „Nastavi na porudžbinu". */
export function CartView() {
  const lines = useCart();
  const [retry, setRetry] = useState(0);
  const [state] = useQuote(lines, retry);

  if (lines === null || (lines.length > 0 && state.status === "loading")) {
    return (
      <div role="status" aria-label={c.checking} className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="h-40 rounded-[var(--radius-panel)] bg-field" />
        <div className="h-56 rounded-[var(--radius-panel)] bg-field" />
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

  const continueBtn = (label: React.ReactNode) =>
    blocked ? (
      <span aria-disabled className={`${btnPrimary} pointer-events-none h-14 w-full gap-3 opacity-60`}>
        {label}
      </span>
    ) : (
      <Link href="/merch/porudzbina" className={`${btnPrimary} h-14 w-full gap-3`}>
        {label}
      </Link>
    );

  return (
    <div className="mt-4 grid gap-6 md:mt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-16">
      <ul className="divide-y divide-hairline">
        {quote.lines.map((l) => {
          const issue = issueText(l);
          const variant = [l.colorLabel, l.size].filter(Boolean).join(" · ");
          return (
            <li key={l.variantId} className="flex gap-4 py-5 md:gap-6">
              <Link
                href={l.slug ? `/merch/${l.slug}` : "/merch"}
                className="relative h-30 w-24 shrink-0 overflow-hidden rounded-[var(--radius-inner)] bg-fill md:h-40 md:w-32"
                tabIndex={-1}
                aria-hidden
              >
                {l.imageUrl && <Image src={l.imageUrl} alt="" fill sizes="128px" className="object-cover" />}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-t4 font-semibold md:text-t3">{l.name || "—"}</p>
                    {variant && <p className="text-t5 text-ink-2">{variant}</p>}
                  </div>
                  <p className="shrink-0 text-t4 font-semibold tabular-nums">{rsd(l.lineTotalCents)}</p>
                </div>
                {issue && (
                  <p role="alert" className="mt-1 text-t5 text-danger">
                    {issue}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                  {l.maxQuantity > 0 ? (
                    <div role="group" aria-label={c.qty} className="-ml-1 flex items-center rounded-full bg-fill">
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

      <aside className="panel buy-panel border-hairline p-6 max-lg:border-t max-lg:pt-6! lg:sticky lg:top-8">
        <Summary quote={quote} />
        {blocked && (
          <p role="alert" className="mt-4 text-t5 text-danger">
            {c.fixIssues}
          </p>
        )}
        <div className="mt-6 hidden lg:block">{continueBtn(c.continue)}</div>
        <p className="mt-4 text-t5 text-ink-2">{c.seller(quote.partner.company.name)}</p>
        <p className="mt-1 text-t5 text-ink-2">{c.separate}</p>
      </aside>

      <BottomBar hideFrom="lg">
        {continueBtn(
          <>
            {c.continue}
            <span className="tabular-nums">{rsd(quote.totalCents)}</span>
          </>,
        )}
      </BottomBar>
    </div>
  );
}
