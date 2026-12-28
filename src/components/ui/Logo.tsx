"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { sr } from "@/i18n/sr";

/** Stranice između kojih se prelazi prekidačem: na njima je logo jedan, zajednički. */
export const TAB_PAGES = ["/", "/merch", "/account"];

function LogoLink({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label={sr.nav.home} className={`flex h-11 shrink-0 items-center pr-2 ${className}`}>
      <Image
        src="/brand/logo-vodoravni.webp"
        alt={sr.nav.logo}
        width={900}
        height={270}
        sizes="128px"
        loading="eager"
        decoding="sync"
        className="h-9 w-[120px] object-contain object-left"
      />
    </Link>
  );
}

/** Vodoravni logo emisije u gornjoj traci. Gde stoji zajednički logo, ovde ostaje samo njegovo mesto. */
export function Logo({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  if (TAB_PAGES.includes(pathname)) return <span aria-hidden className={`h-11 w-[128px] shrink-0 ${className}`} />;
  return <LogoLink className={className} />;
}

/** Zajednički logo iz korenskog rasporeda: pri prelasku sa stranice na stranicu se ne crta ponovo, pa ne trepne. */
export function SharedLogo() {
  const pathname = usePathname();
  if (!TAB_PAGES.includes(pathname)) return null;
  // Stalan sopstveni sloj: bez njega se logo na početku i kraju animacije iscrta za nijansu drugačije.
  return <LogoLink className="absolute! will-change-transform top-[calc(var(--safe-top)+21px)] left-4 z-30 md:top-[calc(var(--safe-top)+24px)] md:left-8" />;
}
