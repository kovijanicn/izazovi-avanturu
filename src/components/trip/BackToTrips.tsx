"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { sr } from "@/i18n/sr";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { closeTrip, rememberTrip } from "@/components/ui/morph";

/** Nazad na početnu: stranica se skupi u karticu putovanja. */
export function BackToTrips({ slug }: { slug: string }) {
  const router = useRouter();
  useEffect(() => rememberTrip(slug), [slug]);
  return (
    <Link
      href="/"
      aria-label={sr.nav.back}
      className="flex h-11 shrink-0 items-center gap-1 rounded-full pr-4 pl-3 text-ink glass transition-colors hover:[background:var(--fill)]"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        closeTrip(router, slug);
      }}
    >
      <ChevronLeftIcon className="size-5" />
      <span className="text-t5 font-semibold">{sr.nav.back}</span>
    </Link>
  );
}
