"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { sr } from "@/i18n/sr";
import { btnPrimary } from "@/components/ui/button";
import { track } from "@/components/analytics/track";
import { CheckoutSheet } from "./CheckoutSheet";
import type { CheckoutTrip, PriceInfo } from "./types";

type Ctx = { openCheckout: () => void; price: PriceInfo; slug: string };

const PurchaseContext = createContext<Ctx | null>(null);

/** Drži stanje checkout-a za stranicu putovanja; dugmad „Kupi blueprint" ga otvaraju. */
export function PurchaseProvider({
  trip,
  price,
  children,
}: {
  trip: CheckoutTrip;
  price: PriceInfo;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const openCheckout = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);
  const value = useMemo(() => ({ openCheckout, price, slug: trip.slug }), [openCheckout, price, trip.slug]);

  return (
    <PurchaseContext.Provider value={value}>
      {children}
      <CheckoutSheet open={open} onClose={close} trip={trip} price={price} />
    </PurchaseContext.Provider>
  );
}

export function BuyButton({ className = "", withPrice = false }: { className?: string; withPrice?: boolean }) {
  const ctx = useContext(PurchaseContext);
  return (
    <button
      type="button"
      onClick={() => {
        track("buy_click", { trip: ctx?.slug ?? null });
        ctx?.openCheckout();
      }}
      className={`${btnPrimary} ${className}`}
    >
      <span>{sr.trip.buy}</span>
      {withPrice && ctx && (
        <span className="tabular-nums">
          {ctx.price.original && (
            <s className="mr-2 font-normal">
              <span className="sr-only">{sr.trip.oldPrice}: </span>
              {ctx.price.original}
            </s>
          )}
          {ctx.price.current}
        </span>
      )}
    </button>
  );
}

/** Cena: prekrižena stara cena ako je akcija. */
export function PriceTag({ size = "md" }: { size?: "md" | "lg" }) {
  const ctx = useContext(PurchaseContext);
  if (!ctx) return null;
  const { price } = ctx;
  return (
    <div className="flex items-baseline gap-2 tabular-nums">
      <span className={`${size === "lg" ? "text-t2" : "text-t3"} font-semibold`}>
        {price.current}
      </span>
      {price.original && (
        <s className={`${size === "lg" ? "text-t5" : "text-t6"} text-ink-2`}>
          <span className="sr-only">{sr.trip.oldPrice}: </span>
          {price.original}
        </s>
      )}
    </div>
  );
}
