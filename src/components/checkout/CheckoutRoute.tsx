"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckoutSheet } from "./CheckoutSheet";
import type { CheckoutTrip, PriceInfo } from "./types";

/** /checkout/[slug]: odmah otvara checkout (cilj auth callback-a); zatvaranje vodi na stranicu putovanja. */
export function CheckoutRoute({ trip, price }: { trip: CheckoutTrip; price: PriceInfo }) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  return (
    <CheckoutSheet
      open={open}
      onClose={() => {
        setOpen(false);
        router.push(`/trip/${trip.slug}`);
      }}
      trip={trip}
      price={price}
    />
  );
}
