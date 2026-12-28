import Link from "next/link";
import { sr } from "@/i18n/sr";
import { UserIcon } from "@/components/ui/icons";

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

/** Donji prekidač na telefonu: dve prodavnice. Kupljeno („Moja putovanja") je odvojeno, gore desno. */
export function TabBar() {
  const items = [
    { href: "/", label: sr.nav.trips, Icon: RouteIcon, active: true },
    { href: "/merch", label: sr.nav.merch, Icon: ShirtIcon, active: false },
  ];
  return (
    <nav aria-label={sr.nav.main} className="shrink-0 px-4 pb-[calc(var(--safe-bottom)+12px)]">
      <ul className="grid h-14 grid-cols-2 gap-1 rounded-full bg-[var(--switch)] p-1">
        {items.map(({ href, label, Icon, active }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex h-full items-center justify-center gap-2 rounded-full text-t4 font-semibold ${
                active ? "bg-[var(--switch-on)] text-ink shadow-[0_1px_4px_rgb(0_0_0/0.14)]" : "text-ink/75"
              }`}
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
export function MyTripsLink() {
  return (
    <Link
      href="/account"
      className="flex h-11 items-center gap-1.5 rounded-full bg-elevated pr-3.5 pl-3 text-t5 font-semibold whitespace-nowrap text-ink shadow-[0_1px_4px_rgb(0_0_0/0.14)]"
    >
      <UserIcon className="size-5 max-[374px]:hidden" />
      {sr.nav.myTrips}
    </Link>
  );
}
