"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { sr } from "@/i18n/sr";
import { CheckoutSheet } from "./CheckoutSheet";
import type { CheckoutTrip, PriceInfo } from "./types";

type Ctx = { openCheckout: () => void; price: PriceInfo };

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
  const value = useMemo(() => ({ openCheckout, price }), [openCheckout, price]);

  return (
    <PurchaseContext.Provider value={value}>
      {children}
      <CheckoutSheet open={open} onClose={close} trip={trip} price={price} />
    </PurchaseContext.Provider>
  );
}

export function BuyButton({ className = "" }: { className?: string }) {
  const ctx = useContext(PurchaseContext);
  return (
    <button
      type="button"
      onClick={ctx?.openCheckout}
      className={`flex h-12 items-center justify-center rounded-[var(--radius-button)] bg-accent px-6 text-[16px] font-semibold text-black shadow-[0_8px_30px_rgb(255_122_26/0.35)] transition-colors hover:bg-accent-hover active:bg-accent-pressed ${className}`}
    >
      {sr.trip.buy}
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
      <span className={`${size === "lg" ? "text-[32px]" : "text-[22px]"} font-semibold leading-none title-tight`}>
        {price.current}
      </span>
      {price.original && (
        <s className="text-[14px] text-white/45">
          <span className="sr-only">{sr.trip.oldPrice}: </span>
          {price.original}
        </s>
      )}
    </div>
  );
}
