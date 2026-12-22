import Link from "next/link";
import { sr } from "@/i18n/sr";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Blaze } from "./Blaze";
import { MainNav, TabBar } from "./MainNav";

/** Dugme sa ikonicom (48 px), bez podloge. */
export const iconButton =
  "grid size-12 shrink-0 place-items-center rounded-[var(--radius-control)] text-ink transition-colors hover:bg-fill";

export function Logo() {
  return (
    <Link href="/" className="flex h-12 items-center gap-2.5 text-ink">
      <Blaze className="size-7 shrink-0" />
      <span className="font-display text-[26px] leading-none font-extrabold whitespace-nowrap">{sr.nav.logo}</span>
    </Link>
  );
}

/**
 * Gornja traka: znak i ime levo, glavna navigacija (od tableta), `actions` (npr. korpa) i tema desno.
 * Na telefonu je glavna navigacija na dnu ekrana (`TabBar`); `tabs={false}` je sklanja gde na dnu stoji
 * traka za kupovinu.
 */
export function TopBar({
  className = "",
  actions,
  tabs = true,
}: {
  className?: string;
  actions?: React.ReactNode;
  tabs?: boolean;
}) {
  return (
    <>
      <header className={`relative z-20 border-b border-hairline bg-bg pt-[var(--safe-top)] ${className}`}>
        <div className="mx-auto flex h-14 max-w-[1304px] items-center justify-between gap-6 pr-1 pl-4 md:h-[72px] md:px-8">
          <Logo />
          <div className="flex items-center md:gap-6">
            <MainNav />
            <div className="flex items-center">
              {actions}
              <ThemeToggle className={iconButton} />
            </div>
          </div>
        </div>
      </header>
      {tabs && <TabBar />}
    </>
  );
}
