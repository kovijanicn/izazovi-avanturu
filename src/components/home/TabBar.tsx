import Link from "next/link";
import { sr } from "@/i18n/sr";

/** Donji meni na telefonu: tri reči, bez ikonica koje treba pogađati. Za sada samo na početnoj. */
export function TabBar() {
  const items = [
    ["/", sr.nav.trips],
    ["/merch", sr.nav.merch],
    ["/account", sr.nav.myTrips],
  ];
  return (
    <nav aria-label={sr.nav.main} className="shrink-0 bg-bg pb-[var(--safe-bottom)]">
      <ul className="flex h-14 items-stretch justify-between px-2">
        {items.map(([href, label], i) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={i === 0 ? "page" : undefined}
              className={`flex h-full items-center px-3 text-[16px] ${i === 0 ? "font-semibold text-ink" : "text-ink-2"}`}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
