"use client";

import { useMemo, useState } from "react";
import type { TripMaterialsOverview } from "@/types";
import { sr } from "@/i18n/sr";
import { ExternalIcon, MapPinIcon } from "@/components/ui/icons";
import { btnSecondary } from "@/components/ui/button";
import { PinNumber } from "./DayCard";
import { RouteMap, projectPlaces } from "./RouteMap";

const W = 640;
const H = 480;

/** Mapa rute: SVG bez ključeva, filter po danu, tačke se biraju na mapi ili u listi; svaka vodi u Google Maps. */
export function MaterialsMap({ materials }: { materials: TripMaterialsOverview }) {
  const [day, setDay] = useState<number | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const dayNumbers = useMemo(
    () => [...new Set(materials.places.map((p) => p.dayNumber).filter((d): d is number => d !== null))].sort((a, b) => a - b),
    [materials.places],
  );
  const places = useMemo(() => {
    const list = day === null ? materials.places : materials.places.filter((p) => p.dayNumber === day);
    return [...list].sort((a, b) => (a.dayNumber ?? Infinity) - (b.dayNumber ?? Infinity));
  }, [materials.places, day]);
  // Okvir: ceo put (stabilna mapa) ili samo izabrani dan (uvećano).
  const bounds = day === null ? materials.bounds : null;
  const projected = projectPlaces(places, bounds, W, H);

  const chip = (selected: boolean) =>
    `h-12 shrink-0 rounded-[var(--radius-control)] px-4 text-t4 whitespace-nowrap transition-colors ${
      selected ? "bg-ink font-semibold text-bg" : "bg-fill text-ink hover:bg-fill-2"
    }`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setDay(null)} className={chip(day === null)} aria-pressed={day === null}>
          {sr.materials.wholeTrip}
        </button>
        {dayNumbers.map((d) => (
          <button key={d} type="button" onClick={() => setDay(d)} className={chip(day === d)} aria-pressed={day === d}>
            {sr.materials.dayShort(d)}
          </button>
        ))}
      </div>

      <div className="panel overflow-hidden p-3">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-inner)]">
          <RouteMap places={places} bounds={bounds} width={W} height={H} activeId={activeId} label={sr.materials.mapLabel(materials.title)} />
          {/* Dodirne mete preko tačaka (44 px), na istim koordinatama kao SVG. */}
          {projected.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActiveId(p.id)}
              aria-label={sr.materials.showOnMap(p.name)}
              className="absolute size-11 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ left: `${((p.x / W) * 100).toFixed(3)}%`, top: `${((p.y / H) * 100).toFixed(3)}%` }}
            />
          ))}
        </div>

        <ul className="mt-2 divide-y divide-hairline px-3">
          {projected.map((p) => {
            const active = p.id === activeId;
            return (
              <li key={p.id} className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveId(p.id)}
                  aria-pressed={active}
                  className="flex min-h-14 min-w-0 flex-1 items-center gap-4 py-2 text-left"
                >
                  <PinNumber n={p.n} active={active} />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-t4 ${active ? "font-semibold" : ""}`}>{p.name}</span>
                    {p.note && active && <span className="block text-t5 text-ink-2">{p.note}</span>}
                  </span>
                  <span className="shrink-0 text-t5 text-ink-2 tabular-nums">
                    {p.dayNumber !== null ? sr.materials.dayShort(p.dayNumber) : sr.materials.allDays}
                  </span>
                </button>
                <a
                  href={p.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${sr.materials.openInMaps}: ${p.name}`}
                  className="grid size-11 shrink-0 place-items-center rounded-[var(--radius-control)] text-ink-2 transition-colors hover:bg-fill hover:text-ink"
                >
                  <ExternalIcon className="size-5" />
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      {materials.mapsUrl && (
        <a href={materials.mapsUrl} target="_blank" rel="noopener noreferrer" className={`${btnSecondary} w-full`}>
          <MapPinIcon className="size-5" />
          {sr.materials.wholeRoute}
        </a>
      )}
    </div>
  );
}
