"use client";

import Link from "next/link";
import { merch } from "@/i18n/sr-merch";
import { iconButton } from "@/components/ui/TopBar";
import { BagIcon } from "./icons";
import { useCartCount } from "./cart";

/** Ikonica korpe u gornjoj traci sa brojem stavki . */
export function CartButton() {
  const count = useCartCount();
  return (
    <Link href="/merch/korpa" aria-label={merch.cart.open(count)} className={`${iconButton} relative`}>
      <BagIcon className="size-5" />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute top-0.5 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[13px] leading-none font-bold text-on-accent tabular-nums"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
