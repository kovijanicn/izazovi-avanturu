import type { TransportMode, TripStatIcon } from "@/types";

type IconProps = { className?: string };

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
};

export function UserIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 19.5c1.3-3.2 4-4.8 7-4.8s5.7 1.6 7 4.8" />
    </svg>
  );
}

export function ChevronLeftIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M14.5 5.5 8 12l6.5 6.5" />
    </svg>
  );
}

export function ChevronRightIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M9.5 5.5 16 12l-6.5 6.5" />
    </svg>
  );
}

/** Sunce: krug i osam kratkih zraka (svetla tema). */
export function SunIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v1.8M12 19.2V21M3 12h1.8M19.2 12H21M5.6 5.6l1.3 1.3M17.1 17.1l1.3 1.3M5.6 18.4l1.3-1.3M17.1 6.9l1.3-1.3" />
    </svg>
  );
}

/** Mesec: srp (tamna tema). */
export function MoonIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M19.5 14.6A7.8 7.8 0 0 1 9.4 4.5a7.8 7.8 0 1 0 10.1 10.1z" />
    </svg>
  );
}

/** Ruta: dve tačke spojene krivudavim putem. */
export function RouteIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="6" cy="18.5" r="2" />
      <circle cx="18" cy="5.5" r="2" />
      <path d="M8 18.5h7a3.25 3.25 0 0 0 0-6.5H9a3.25 3.25 0 0 1 0-6.5h7" />
    </svg>
  );
}

/** Kupljena putovanja: karta. */
export function TicketIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M3.5 7h17v3.2a1.9 1.9 0 0 0 0 3.6V17h-17v-3.2a1.9 1.9 0 0 0 0-3.6z" />
      <path d="M14.5 7v2M14.5 11v2M14.5 15v2" />
    </svg>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function LockIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </svg>
  );
}

export function PlayIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function GoogleIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="#4285F4"
        d="M22.5 12.27c0-.78-.07-1.53-.2-2.27H12v4.3h5.9a5.05 5.05 0 0 1-2.2 3.3v2.76h3.56c2.08-1.92 3.24-4.74 3.24-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.15-4.53H2.17v2.84A11 11 0 0 0 12 23z"
      />
      <path fill="#FBBC05" d="M5.85 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.17a11 11 0 0 0 0 9.9z" />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.17 7.05l3.68 2.84C6.71 7.3 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

/** Ikonice za stat pill-ove (⟳ ↗ ☀ ❄ €…). */
export function StatIcon({ icon, className }: IconProps & { icon: TripStatIcon }) {
  switch (icon) {
    case "distance":
      return (
        <svg {...base} className={className}>
          <path d="M20 12a8 8 0 1 1-2.34-5.66" />
          <path d="M20 4.5v4h-4" />
        </svg>
      );
    case "altitude":
      return (
        <svg {...base} className={className}>
          <path d="M6 18 18 6M9 6h9v9" />
        </svg>
      );
    case "temperature":
      return (
        <svg {...base} className={className}>
          <circle cx="12" cy="12" r="3.8" />
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
        </svg>
      );
    case "snow":
      return (
        <svg {...base} className={className}>
          <path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5" />
          <path d="m9.5 4 2.5 2 2.5-2M9.5 20l2.5-2 2.5 2" />
        </svg>
      );
    case "budget":
      return (
        <svg {...base} className={className}>
          <path d="M17.5 6.2A7 7 0 1 0 17.5 17.8" />
          <path d="M4 10.2h9M4 13.8h9" />
        </svg>
      );
    case "days":
      return (
        <svg {...base} className={className}>
          <rect x="4" y="5.5" width="16" height="14.5" rx="3" />
          <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
        </svg>
      );
    case "countries":
      return (
        <svg {...base} className={className}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.5 12h17M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5S9.7 5.9 12 3.5z" />
        </svg>
      );
    case "terrain":
      // makadam: put koji vijuga ka horizontu
      return (
        <svg {...base} className={className}>
          <path d="M3.5 19.5c3-1.2 5.2-3.2 5.6-5.6.4-2.3 2.3-3.6 4.4-4.2 1.8-.5 3-1.6 3.4-3.2" />
          <path d="M9.5 20.5c2.4-1.6 3.8-3.6 4.3-5.8.4-1.8 1.7-3 3.6-3.6M3.5 6.5l3-2 3 2.5" />
        </svg>
      );
    case "vehicle":
      // terensko vozilo
      return (
        <svg {...base} className={className}>
          <path d="M3.5 15.5V12l2-4.5h9l2.5 4.5h1.5a2 2 0 0 1 2 2v1.5h-2" />
          <path d="M5.5 15.5h-2M14.5 15.5h-5M5.5 12h11.5M10.5 7.5V12" />
          <circle cx="7.5" cy="16" r="2" />
          <circle cx="16.5" cy="16" r="2" />
        </svg>
      );
    default:
      return null;
  }
}

export function MapPinIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 20.5s-6.5-5.6-6.5-10.6a6.5 6.5 0 0 1 13 0c0 5-6.5 10.6-6.5 10.6z" />
      <circle cx="12" cy="9.8" r="2.3" />
    </svg>
  );
}

export function VideoIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="3" />
      <path d="M10.5 9.5v5l4-2.5z" />
    </svg>
  );
}

export function ChecklistIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="m4 7 1.5 1.5L8.5 5.5M4 13.5 5.5 15l3-3M11.5 7.2H20M11.5 13.7H20M11.5 19H20M4.5 19h4" />
    </svg>
  );
}

export function DocIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M7 3.5h6.5L18 8v11a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5z" />
      <path d="M13.5 3.5V8H18M9 12.5h6M9 16h6" />
    </svg>
  );
}

export function DownloadIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />
    </svg>
  );
}

export function ExternalIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M13.5 5.5H18.5V10.5M18.5 5.5 11 13M16 14v4a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 5 18v-8a1.5 1.5 0 0 1 1.5-1.5h4" />
    </svg>
  );
}

export function ShieldIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 3.5 19 6v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </svg>
  );
}

export function ListIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M8.5 6.5H20M8.5 12H20M8.5 17.5H20M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" />
    </svg>
  );
}

export function AlertIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v5.5M12 16.3v.2" />
    </svg>
  );
}

export function CloudOffIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 4l16 16M8.5 7.6A5.5 5.5 0 0 1 17 11a3.8 3.8 0 0 1 2.9 5.3M16 18.5H7.3a4.3 4.3 0 0 1-.9-8.5" />
    </svg>
  );
}

/** Prevoz (dan po dan). */
export function TransportIcon({ mode, className }: IconProps & { mode: TransportMode }) {
  switch (mode) {
    case "plane":
      return (
        <svg {...base} className={className}>
          <path d="M20.5 15.5v-1.8l-7.5-4.6V4.5a1 1 0 0 0-2 0v4.6l-7.5 4.6v1.8l7.5-2.3v4.6l-2 1.4v1.3l3-.8 3 .8v-1.3l-2-1.4v-4.6z" />
        </svg>
      );
    case "train":
      return (
        <svg {...base} className={className}>
          <rect x="6" y="3.5" width="12" height="14" rx="3.5" />
          <path d="M6 11h12M9.5 14.5h.01M14.5 14.5h.01M8.5 17.5 6.5 20.5M15.5 17.5l2 3" />
        </svg>
      );
    case "bus":
      return (
        <svg {...base} className={className}>
          <rect x="5" y="3.5" width="14" height="14.5" rx="3" />
          <path d="M5 11h14M8.5 14.8h.01M15.5 14.8h.01M7.5 18v2.5M16.5 18v2.5" />
        </svg>
      );
    case "car":
    case "taxi":
      return (
        <svg {...base} className={className}>
          <path d="M4.5 16.5v-4l1.8-4.5a2 2 0 0 1 1.9-1.3h7.6a2 2 0 0 1 1.9 1.3l1.8 4.5v4z" />
          <path d="M4.5 12.5h15M7.5 16.5v2M16.5 16.5v2" />
        </svg>
      );
    case "walk":
      return (
        <svg {...base} className={className}>
          <circle cx="13" cy="4.8" r="1.6" />
          <path d="m9.5 20.5 2.3-6 2.7 2.5v3.5M10.5 9.5l2.5-1.5 2.2 3.5 2.3 1M9 13l1.5-3.5L8 11.5" />
        </svg>
      );
    case "ski":
      return (
        <svg {...base} className={className}>
          <circle cx="15.5" cy="4.8" r="1.6" />
          <path d="M3.5 15.5 19 21M8.5 9.5l4.5-1.5 1.5 4-3.5 2 1.5 4M13 8l3.5 3h2.5" />
        </svg>
      );
    case "cable_car":
      return (
        <svg {...base} className={className}>
          <path d="M3.5 4.5 20.5 8M12 6.3V10" />
          <rect x="6.5" y="10" width="11" height="9.5" rx="2.5" />
          <path d="M6.5 14h11" />
        </svg>
      );
    case "boat":
      return (
        <svg {...base} className={className}>
          <path d="M4 15.5h16l-2 4H6zM12 4v11.5M12 5.5l5.5 7.5H12" />
        </svg>
      );
    case "bike":
      return (
        <svg {...base} className={className}>
          <circle cx="6" cy="16" r="3.5" />
          <circle cx="18" cy="16" r="3.5" />
          <path d="M6 16 9.5 9h6L18 16M9.5 9 12 16h2.5L15.5 9M13.5 6h2.5" />
        </svg>
      );
    default:
      return null;
  }
}
