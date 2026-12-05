import Link from "next/link";
import { sr } from "@/i18n/sr";
import { UserIcon } from "@/components/ui/icons";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

/** Okrugla ikonica-dugme (44 px). Na telefonu stoji sama pa je staklena; na desktopu je u staklenoj traci. */
export const circleButton =
  "grid size-11 shrink-0 place-items-center rounded-full text-ink transition-colors glass hover:bg-fill md:[background:transparent] md:[box-shadow:none] md:[backdrop-filter:none] md:hover:[background:var(--fill)]";

/** Staklena okrugla kontrola koja pluta nad fotografijom (npr. nazad na stranici putovanja). */
export const glassCircle =
  "grid size-11 shrink-0 place-items-center rounded-full text-ink glass transition-colors hover:[background:var(--fill)]";

/**
 * Gornja traka: logo levo; (opciono `actions`, npr. korpa), prekidač teme i nalog desno.
 * Desktop: plutajuća staklena traka od 720 px, odvojena od ivica (stil B).
 */
export function TopBar({ className = "", actions }: { className?: string; actions?: React.ReactNode }) {
  return (
    <header
      className={`relative z-20 px-4 pt-[calc(var(--safe-top)+8px)] md:px-8 md:pt-[calc(var(--safe-top)+16px)] ${className}`}
    >
      <div className="mx-auto flex max-w-[720px] items-center justify-between md:h-14 md:rounded-full md:pr-2 md:pl-6 md:glass">
        <Link
          href="/"
          className="flex h-11 items-center pl-1 text-t5 font-semibold text-ink transition-opacity hover:opacity-70 md:pl-0"
        >
          {sr.nav.logo}
        </Link>
        <div className="flex items-center gap-2">
          {actions}
          <ThemeToggle className={circleButton} />
          <Link href="/account" aria-label={sr.nav.account} className={circleButton}>
            <UserIcon className="size-5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
