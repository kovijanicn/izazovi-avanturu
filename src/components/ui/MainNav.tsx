"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { sr } from "@/i18n/sr";
import { BagIcon } from "@/components/merch/icons";
import { RouteIcon, TicketIcon } from "./icons";

const items = [
  { href: "/", label: sr.nav.trips, Icon: RouteIcon, match: (p: string) => p === "/" || p.startsWith("/trip") },
  { href: "/merch", label: sr.nav.merch, Icon: BagIcon, match: (p: string) => p.startsWith("/merch") },
  { href: "/account", label: sr.nav.account, Icon: TicketIcon, match: (p: string) => p.startsWith("/account") || p.startsWith("/moja-putovanja") },
];

/** Glavna navigacija u gornjoj traci (tablet i desktop). */
export function MainNav() {
  const path = usePathname();
  return (
    <nav aria-label={sr.nav.main} className="hidden items-stretch gap-8 md:flex">
      {items.map(({ href, label, match }) => {
        const on = match(path);
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={`flex h-[72px] items-center border-b-[3px] pt-[3px] text-t4 font-semibold transition-colors ${
              on ? "border-accent text-ink" : "border-transparent text-ink-2 hover:text-ink"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Donja navigacija na telefonu: tri stavke, uvek sa nazivom ispod ikonice. */
export function TabBar() {
  const path = usePathname();
  return (
    <nav aria-label={sr.nav.main} className="bar fixed inset-x-0 bottom-0 z-40 border-t border-hairline pb-[var(--safe-bottom)] md:hidden">
      <ul className="grid h-[var(--tab-h)] grid-cols-3">
        {items.map(({ href, label, Icon, match }) => {
          const on = match(path);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={on ? "page" : undefined}
                className={`flex h-full flex-col items-center justify-center gap-0.5 border-t-[3px] pb-[3px] text-t6 font-semibold ${
                  on ? "border-accent text-ink" : "border-transparent text-ink-2"
                }`}
              >
                <Icon className="size-6" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
