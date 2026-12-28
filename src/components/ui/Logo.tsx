import Image from "next/image";
import Link from "next/link";
import { sr } from "@/i18n/sr";

/** Logo emisije: uspravni na telefonu, vodoravni od tableta. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label={sr.nav.home} className={`flex shrink-0 items-center ${className}`}>
      <Image src="/brand/logo-uspravni.webp" alt={sr.nav.logo} width={480} height={438} sizes="90px" loading="eager" className="h-[70px] w-auto md:hidden" />
      <Image src="/brand/logo-vodoravni.webp" alt={sr.nav.logo} width={900} height={270} sizes="180px" loading="eager" className="hidden h-11 w-auto md:block" />
    </Link>
  );
}
