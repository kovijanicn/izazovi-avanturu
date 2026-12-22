import type { TripMaterialsPreview } from "@/types";
import { sr } from "@/i18n/sr";
import { countLabel } from "@/components/ui/format";
import { LockIcon } from "@/components/ui/icons";
import { RouteMap } from "@/components/materials/RouteMap";

/**
 * Zamućen pregled mape: tačke besplatnog dana na pravim koordinatama u okviru cele rute,
 * zamućene; preko njih broj svih tačaka. Cela mapa se otključava kupovinom.
 */
export function MapPreview({ preview }: { preview: TripMaterialsPreview }) {
  const places = countLabel(preview.counts.places, sr.units.places);
  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius-inner)] bg-fill">
      <div aria-hidden className="absolute -inset-2 blur-xs">
        <RouteMap places={preview.dayPlaces} bounds={preview.bounds} label="" />
      </div>
      <div className="absolute inset-x-0 bottom-0 p-3">
        <div className="flex items-center gap-3 rounded-[var(--radius-inner)] bg-elevated p-3 shadow-[inset_0_0_0_1px_var(--hairline)]">
          <span className="grid size-11 shrink-0 place-items-center rounded-[var(--radius-control)] bg-fill">
            <LockIcon className="size-5" />
          </span>
          <div>
            <p className="text-t4 font-semibold tabular-nums">{sr.trip.mapLocked(places)}</p>
            <p className="text-t6 text-ink-2">{sr.trip.mapLockedHint}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
