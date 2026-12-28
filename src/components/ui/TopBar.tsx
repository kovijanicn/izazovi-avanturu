import { Logo } from "@/components/ui/Logo";
import { MyTripsLink } from "@/components/ui/MainTabs";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

/** Okrugla ikonica-dugme (44 px). Na telefonu staklena, na računaru bez podloge. */
export const circleButton =
  "grid size-11 shrink-0 place-items-center rounded-full text-ink transition-colors glass hover:bg-fill md:[background:transparent] md:[box-shadow:none] md:[backdrop-filter:none] md:hover:[background:var(--fill)]";

/** Staklena okrugla kontrola koja pluta nad fotografijom (npr. nazad na stranici putovanja). */
export const glassCircle =
  "grid size-11 shrink-0 place-items-center rounded-full text-ink glass transition-colors hover:[background:var(--fill)]";

/**
 * Gornja traka: logo levo; (opciono `actions`, npr. korpa), kupljena putovanja i tema desno.
 * Na računaru u sredini stoji prekidač „Putovanja | Merch" (MainTabs, iz korenskog rasporeda).
 */
export function TopBar({ className = "", actions }: { className?: string; actions?: React.ReactNode }) {
  return (
    <header
      className={`relative z-20 px-4 pt-[calc(var(--safe-top)+13px)] md:px-8 md:pt-[calc(var(--safe-top)+16px)] ${className}`}
    >
      <div className="flex h-15 items-center justify-between gap-2">
        <Logo />
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          <MyTripsLink />
          <ThemeToggle className={circleButton} />
        </div>
      </div>
    </header>
  );
}
