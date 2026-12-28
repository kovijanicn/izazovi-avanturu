"use client";

import Link from "next/link";
import { merch } from "@/i18n/sr-merch";
import { circleButton } from "@/components/ui/TopBar";
import { BagIcon } from "./icons";
import { useCartCount } from "./cart";

/** Ikonica korpe u gornjoj traci sa brojem stavki (broj je neutralan, ne akcenat). */
export function CartButton({ className = `${circleButton} max-md:[background:transparent] max-md:[box-shadow:none] max-md:[backdrop-filter:none]` }: { className?: string }) {
  const count = useCartCount();
  return (
    <Link href="/merch/korpa" aria-label={merch.cart.open(count)} className={`${className} relative`}>
      <BagIcon className="size-5" />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-t6 font-semibold text-bg tabular-nums md:top-0 md:right-0"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
