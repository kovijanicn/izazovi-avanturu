import Image from "next/image";
import Link from "next/link";
import { sr } from "@/i18n/sr";

/** Vodoravni logo emisije. Kad u traci nema mesta (merch sa korpom na uskom telefonu), sam se suzi. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label={sr.nav.home} className={`flex h-11 min-w-0 items-center pr-2 ${className}`}>
      <Image
        src="/brand/logo-vodoravni.webp"
        alt={sr.nav.logo}
        width={900}
        height={270}
        sizes="128px"
        loading="eager"
        className="h-9 w-[120px] min-w-0 object-contain object-left md:h-6 md:w-20"
      />
    </Link>
  );
}
