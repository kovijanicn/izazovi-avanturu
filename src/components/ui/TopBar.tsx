import Link from "next/link";
import { sr } from "@/i18n/sr";
import { UserIcon } from "@/components/ui/icons";

/** Gornja traka: mali logo levo, okrugla staklena ikonica naloga desno. */
export function TopBar({ className = "" }: { className?: string }) {
  return (
    <header
      className={`relative z-20 flex items-center justify-between px-5 pt-[calc(var(--safe-top)+10px)] md:px-8 md:pt-[calc(var(--safe-top)+20px)] ${className}`}
    >
      <Link
        href="/"
        className="flex h-11 items-center text-[15px] font-semibold title-tight text-white/90 transition-opacity hover:opacity-80"
      >
        {sr.nav.logo}
      </Link>
      <Link
        href="/account"
        aria-label={sr.nav.account}
        className="glass grid size-11 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/15"
      >
        <UserIcon className="size-5" />
      </Link>
    </header>
  );
}
