"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { sr } from "@/i18n/sr";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { closeTrip, rememberTrip } from "@/components/ui/morph";

/** Nazad na početnu: stranica se skupi u karticu putovanja. */
export function BackToTrips({ slug, className }: { slug: string; className: string }) {
  const router = useRouter();
  useEffect(() => rememberTrip(slug), [slug]);
  return (
    <Link
      href="/"
      aria-label={sr.nav.back}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        closeTrip(router, slug);
      }}
    >
      <ChevronLeftIcon className="size-5" />
      <span className="text-t5 font-semibold lg:hidden">{sr.nav.back}</span>
    </Link>
  );
}
