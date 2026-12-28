"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { sr } from "@/i18n/sr";
import { UserIcon } from "@/components/ui/icons";
import { rememberCard } from "./morph";
import { switchTab } from "./tab-switch";

const svg = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

function ShirtIcon({ className }: { className?: string }) {
  return (
    <svg {...svg} className={className}>
      <path d="M8.5 4 3.5 6.5 5 11l2.5-.8V20h9v-9.8L19 11l1.5-4.5-5-2.5a3.5 3.5 0 0 1-7 0Z" />
    </svg>
  );
}

function RouteIcon({ className }: { className?: string }) {
  return (
    <svg {...svg} className={className}>
      <circle cx="6" cy="18.5" r="2.25" />
      <circle cx="18" cy="5.5" r="2.25" />
      <path d="M8.25 18.5H15a3.25 3.25 0 0 0 0-6.5H9a3.25 3.25 0 0 1 0-6.5h6.75" />
    </svg>
  );
}

/** Stranice na kojima prekidač stoji. Proizvod, korpa i putovanje na dnu imaju svoje dugme za kupovinu. */
const PAGES = ["/", "/merch", "/account"];

/**
 * Prekidač „Putovanja | Merch": na telefonu dole, na računaru gore u sredini. Živi u korenskom rasporedu, pa pri prelasku
 * sa stranice na stranicu ostaje na mestu, a samo oznaka klizne na izabrano.
 */
export function MainTabs() {
  const pathname = usePathname();
  const router = useRouter();
  /** Izabrano, dok stranica još nije zamenjena: oznaka klizne odmah na klik. */
  const [chosen, setChosen] = useState<string | null>(null);
  useEffect(() => setChosen(null), [pathname]);
  if (!PAGES.includes(pathname)) return null;
  const items = [
    { href: "/", label: sr.nav.trips, Icon: RouteIcon },
    { href: "/merch", label: sr.nav.merch, Icon: ShirtIcon },
  ];
  const active = items.findIndex((i) => i.href === (chosen ?? pathname));
  return (
    <nav
      aria-label={sr.nav.main}
      className={`phone-tabs pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(var(--safe-bottom)+12px)] md:absolute md:inset-x-auto md:top-[calc(var(--safe-top)+18px)] md:bottom-auto md:left-[44%] md:w-[248px] md:-translate-x-1/2 md:p-0 lg:left-1/2 lg:w-[320px] ${
        pathname === "/" ? "" : "max-md:bg-[linear-gradient(180deg,transparent,var(--bg)_45%)] max-md:pt-8"
      }`}
    >
      <ul className="pointer-events-auto relative grid h-14 grid-cols-2 rounded-full bg-[var(--switch)] p-1">
        <li
          aria-hidden
          className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-[var(--switch-on)] shadow-[0_1px_4px_rgb(0_0_0/0.14)] transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${
            active === 1 ? "translate-x-full" : ""
          } ${active < 0 ? "opacity-0" : ""}`}
        />
        {items.map(({ href, label, Icon }, i) => (
          <li key={href} className="relative">
            <Link
              href={href}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || pathname === "/account") return;
                e.preventDefault();
                setChosen(href);
                switchTab(router, pathname, href, rememberCard);
              }}
              aria-current={i === active ? "page" : undefined}
              className={`flex h-full items-center justify-center gap-2 rounded-full text-t4 font-semibold transition-colors ${i === active ? "text-ink" : "text-ink/75"}`}
            >
              <Icon className="size-[22px]" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Kupljena putovanja: odvojeno dugme gore desno. */
export function MyTripsLink({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/account"
      className={`flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-elevated pr-3.5 pl-3 text-t5 font-semibold whitespace-nowrap text-ink shadow-[0_1px_4px_rgb(0_0_0/0.14)] ${className}`}
    >
      <UserIcon className="size-5 max-[389px]:hidden" />
      {sr.nav.myTrips}
    </Link>
  );
}
