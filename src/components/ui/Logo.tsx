import Image from "next/image";
import Link from "next/link";
import { sr } from "@/i18n/sr";

/** Logo emisije: uspravni na telefonu, vodoravni od tableta. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label={sr.nav.home} className={`flex h-11 shrink-0 items-center ${className}`}>
      <Image src="/brand/logo-uspravni.webp" alt={sr.nav.logo} width={480} height={438} sizes="48px" loading="eager" className="h-[36px] w-auto md:hidden" />
      <Image src="/brand/logo-vodoravni.webp" alt={sr.nav.logo} width={900} height={270} sizes="96px" loading="eager" className="hidden h-[24px] w-auto md:block" />
    </Link>
  );
}
