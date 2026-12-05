import type { TripDay, TripPlace } from "@/types";
import { sr } from "@/i18n/sr";
import { formatPrice } from "@/lib/pricing";
import { formatKm } from "@/components/ui/format";
import { ExternalIcon, TransportIcon } from "@/components/ui/icons";
import { Markdown } from "@/components/trip/Markdown";

/** Sitna oznaka sekcije unutar kartice (t6, verzal, sekundarno). */
export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-t6 tracking-wide text-ink-2 uppercase">{children}</p>;
}

/** Broj tačke na mapi (isti oblik kao na mapi). */
export function PinNumber({ n, active = false }: { n: number; active?: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid size-6 shrink-0 place-items-center rounded-full text-t6 font-semibold tabular-nums ${
        active ? "bg-accent text-on-accent" : "bg-ink text-bg"
      }`}
    >
      {n}
    </span>
  );
}

/**
 * Sadržaj jednog dana: ruta (od → do, prevoz), opis, mesta i trošak.
 * Isti sadržaj na stranici putovanja (otključan uzorak) i u materijalima (stories kartice).
 */
export function DayCard({
  day,
  places,
  totalDays,
  headingLevel = "h3",
}: {
  day: TripDay;
  places: TripPlace[];
  totalDays: number;
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  const transport = day.transport.map((m) => sr.transport[m]).join(", ");
  return (
    <div>
      <p className="text-t5 text-ink-2 tabular-nums">{sr.trip.dayOf(day.dayNumber, totalDays)}</p>
      <Heading className="mt-1 text-t3 font-semibold md:text-d3">{day.title}</Heading>

      <div className="mt-4 flex items-center gap-3 rounded-[var(--radius-inner)] bg-fill px-4 py-3">
        {day.transport[0] && <TransportIcon mode={day.transport[0]} className="size-6 shrink-0" />}
        <div className="min-w-0">
          <p className="text-t5 font-semibold">
            {day.routeFrom} → {day.routeTo}
          </p>
          <p className="text-t6 text-ink-2 tabular-nums">
            {transport}
            {day.distanceKm !== null && ` · ${formatKm(day.distanceKm)}`}
          </p>
        </div>
      </div>

      {day.descriptionMd && (
        <div className="mt-4">
          <Markdown source={day.descriptionMd} />
        </div>
      )}

      {places.length > 0 && (
        <div className="mt-6">
          <SectionLabel>{sr.trip.placesTitle}</SectionLabel>
          <ul className="mt-2 divide-y divide-hairline">
            {places.map((p, i) => (
              <li key={p.id}>
                <a
                  href={p.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex min-h-12 items-center gap-3 py-2 text-t5"
                >
                  <PinNumber n={i + 1} />
                  <span className="min-w-0 flex-1">
                    <span className="block">{p.name}</span>
                    {p.note && <span className="block text-t6 text-ink-2">{p.note}</span>}
                  </span>
                  <ExternalIcon className="size-[18px] shrink-0 text-ink-2 transition-colors group-hover:text-ink" />
                  <span className="sr-only">{sr.materials.openInMaps}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {day.costCents > 0 && (
        <div className="mt-6 flex items-baseline justify-between gap-4 border-t border-hairline pt-4">
          <div>
            <p className="text-t5 font-semibold">{sr.trip.dayCost}</p>
            {day.costNote && <p className="text-t6 text-ink-2">{day.costNote}</p>}
          </div>
          <p className="text-t4 font-semibold tabular-nums">{formatPrice(day.costCents)}</p>
        </div>
      )}
    </div>
  );
}
