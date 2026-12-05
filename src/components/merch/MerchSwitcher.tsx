import Link from "next/link";
import { merch } from "@/i18n/sr-merch";

/**
 * Prekidač „Rute | Merch": mala plutajuća staklena segmentirana kontrola (stil B).
 * Aktivni segment je puna površina (`--elevated`), tekst akcenta; ostaje statičan link (bez JS-a).
 */
export function MerchSwitcher({ active, className = "" }: { active: "trips" | "merch"; className?: string }) {
  const item = (key: "trips" | "merch", href: string, label: string) => {
    const on = key === active;
    return (
      <Link
        href={href}
        aria-current={on ? "page" : undefined}
        className={`flex h-9 min-w-[84px] items-center justify-center rounded-full px-4 text-t5 font-semibold transition-colors ${
          on ? "bg-elevated text-accent-ink shadow-[inset_0_0_0_1px_var(--hairline)]" : "text-ink-2 hover:text-ink"
        }`}
      >
        {label}
      </Link>
    );
  };
  return (
    <nav aria-label={merch.switcher.label} className={`glass flex h-11 items-center gap-1 rounded-full p-1 ${className}`}>
      {item("trips", "/", merch.switcher.trips)}
      {item("merch", "/merch", merch.switcher.merch)}
    </nav>
  );
}
