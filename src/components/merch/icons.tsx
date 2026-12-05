// Ikonice za merch i konzolu: isti set kao components/ui/icons (linija 1,5 px, 24×24).
type IconProps = { className?: string };

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
};

/** Kesa za kupovinu (korpa). */
export function BagIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M5.5 8h13l-.9 11.2a1.5 1.5 0 0 1-1.5 1.3H7.9a1.5 1.5 0 0 1-1.5-1.3L5.5 8Z" />
      <path d="M9 10V6.5a3 3 0 0 1 6 0V10" />
    </svg>
  );
}

export function MinusIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M6 12h12" />
    </svg>
  );
}

export function TruckIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M3.5 6.5h10v9h-10zM13.5 9.5h3.6l3.4 3.4v2.6h-7" />
      <circle cx="7.5" cy="17.5" r="1.75" />
      <circle cx="17" cy="17.5" r="1.75" />
    </svg>
  );
}

export function ReturnIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M9 7.5 5.5 11 9 14.5" />
      <path d="M5.5 11h9a4 4 0 0 1 0 8H11" />
    </svg>
  );
}

export function RulerIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="m4 15.5 11.5-11.5 4.5 4.5L8.5 20 4 15.5Z" />
      <path d="m8 11.5 2 2M10.5 9l1.5 1.5M13 6.5l2 2" />
    </svg>
  );
}

export function StoreIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4.5 10v9.5h15V10M3.5 5.5h17l-1 4.5h-15l-1-4.5Z" />
      <path d="M10 19.5v-5h4v5" />
    </svg>
  );
}

export function SearchIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="11" cy="11" r="6" />
      <path d="m15.5 15.5 4 4" />
    </svg>
  );
}

export function CopyIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" />
      <path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
    </svg>
  );
}

export function PhoneIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M8 4.5H5.5a1 1 0 0 0-1 1.1C5 13.2 10.8 19 18.4 19.5a1 1 0 0 0 1.1-1V16l-3.5-1.5-1.8 1.8a10.5 10.5 0 0 1-5-5L11 9.5 9.5 6Z" />
    </svg>
  );
}
