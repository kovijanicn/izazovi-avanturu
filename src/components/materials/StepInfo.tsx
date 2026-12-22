import Link from "next/link";
import type { TripDaySummary, TripDownloadStatus, TripMaterialsOverview, TripModuleSummary, TripPlace } from "@/types";
import { sr } from "@/i18n/sr";
import { formatPrice } from "@/lib/pricing";
import { countLabel, formatClock, formatDuration, formatKm } from "@/components/ui/format";
import { Markdown } from "@/components/trip/Markdown";
import { DocIcon, ExternalIcon, MapPinIcon } from "@/components/ui/icons";
import { btnSecondary } from "@/components/ui/button";
import { RouteMap } from "./RouteMap";
import type { Step } from "./steps";

/**
 * Desna kolona („Šta danas radiš") i njeni parnjaci za „Pre puta" i „Celu rutu".
 * Podaci dolaze iz pregleda (bez teksta dana), pa se vide odmah, dok se opis dana još učitava.
 */

const DAYS = ["dan", "dana", "dana"] as const;

function Rows({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="divide-y divide-hairline">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-4 py-3">
          <dt className="shrink-0 text-t5 text-ink-2">{k}</dt>
          <dd className="min-w-0 text-right text-t4 tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function PanelTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-t3 font-semibold">{children}</h2>;
}

function SubTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="mt-6 text-t4 font-semibold">{children}</h3>;
}

function Pin({ n }: { n: number }) {
  return (
    <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-t5 font-semibold text-bg tabular-nums">
      {n}
    </span>
  );
}

function PlacesList({ places }: { places: TripPlace[] }) {
  return (
    <ol className="mt-2 divide-y divide-hairline">
      {places.map((p, i) => (
        <li key={p.id} className="flex gap-3 py-3">
          <Pin n={i + 1} />
          <div className="min-w-0 flex-1">
            <p className="text-t4 font-semibold">{p.name}</p>
            {p.note && <p className="text-t5 text-ink-2">{p.note}</p>}
            <a
              href={p.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="-ml-1 mt-1 inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-control)] px-1 text-t5 font-semibold text-ink underline decoration-hairline underline-offset-4 hover:decoration-ink"
            >
              {sr.materials.openInMaps}
              <ExternalIcon className="size-[18px] shrink-0" />
              <span className="sr-only">: {p.name}</span>
            </a>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function DayInfo({ day, places, tipsMd = null }: { day: TripDaySummary; places: TripPlace[]; tipsMd?: string | null }) {
  const rows: [string, React.ReactNode][] = [
    [sr.materials.from, day.routeFrom],
    [sr.materials.to, day.routeTo],
  ];
  if (day.transport.length) rows.push([sr.materials.transportLabel, day.transport.map((m) => sr.transport[m]).join(", ")]);
  if (day.durationMin != null && day.durationMin > 0) rows.push([sr.materials.duration, formatDuration(day.durationMin)]);
  if (day.distanceKm !== null) rows.push([sr.materials.distance, formatKm(day.distanceKm)]);
  if (day.costCents > 0)
    rows.push([
      sr.materials.dayCost,
      <>
        {formatPrice(day.costCents)}
        <span className="block text-t5 text-ink-2">{sr.materials.perPerson}</span>
      </>,
    ]);

  return (
    <div>
      <PanelTitle>{sr.materials.today}</PanelTitle>
      <div className="mt-2">
        <Rows rows={rows} />
      </div>
      {places.length > 0 && (
        <>
          <SubTitle>{sr.materials.placesToday}</SubTitle>
          <PlacesList places={places} />
          <div className="mt-3 aspect-[4/3] overflow-hidden rounded-[var(--radius-inner)]">
            <RouteMap places={places} bounds={null} width={480} height={360} label={sr.materials.dayMap(day.dayNumber)} />
          </div>
        </>
      )}
      {tipsMd && tipsMd.trim() && (
        <>
          <SubTitle>{sr.materials.tips}</SubTitle>
          <div className="mt-2">
            <Markdown source={tipsMd} />
          </div>
        </>
      )}
    </div>
  );
}

export function PrepInfo({ m }: { m: TripMaterialsOverview }) {
  const km = m.days.reduce((s, d) => s + (d.distanceKm ?? 0), 0);
  const rows: [string, React.ReactNode][] = [];
  if (m.days.length) rows.push([sr.materials.duration, countLabel(m.days.length, DAYS)]);
  if (km > 0) rows.push([sr.materials.totalDistance, formatKm(km)]);
  if (m.budgetTotalCents > 0)
    rows.push([
      sr.materials.budgetLabel,
      <>
        {formatPrice(m.budgetTotalCents)}
        <span className="block text-t5 text-ink-2">{sr.materials.perPerson}</span>
      </>,
    ]);
  if (m.days[0]) rows.push([sr.materials.startPoint, m.days[0].routeFrom]);

  return (
    <div>
      <PanelTitle>{sr.materials.overview}</PanelTitle>
      <div className="mt-2">
        <Rows rows={rows} />
      </div>
      {m.mapsUrl && (
        <a href={m.mapsUrl} target="_blank" rel="noopener noreferrer" className={`${btnSecondary} mt-4 w-full`}>
          <MapPinIcon className="size-5" />
          {sr.materials.openInMaps}
        </a>
      )}
    </div>
  );
}

export function RouteInfo({ steps }: { steps: Step[] }) {
  return (
    <div>
      <PanelTitle>{sr.materials.dayByDay}</PanelTitle>
      <ol className="mt-2 divide-y divide-hairline">
        {steps.map((s) =>
          s.kind === "day" ? (
            <li key={s.id}>
              <Link href={s.href} scroll={false} className="group flex min-h-14 items-center gap-3 py-2">
                <Pin n={s.day.dayNumber} />
                <span className="min-w-0 flex-1 text-t5">
                  <span className="block text-t4 font-semibold group-hover:underline group-hover:underline-offset-4">
                    {sr.materials.stepDay(s.day.dayNumber)}
                  </span>
                  <span className="block text-ink-2">
                    {s.day.routeFrom} → {s.day.routeTo}
                  </span>
                </span>
              </Link>
            </li>
          ) : null,
        )}
      </ol>
    </div>
  );
}

/** Desna kolona za poglavlje: trajanje videa i šta je uz modul za preuzimanje. */
export function ModuleInfo({ module, files }: { module: TripModuleSummary; files: TripDownloadStatus[] }) {
  const rows: [string, React.ReactNode][] = [];
  if (module.video)
    rows.push([sr.materials.videoLength, module.video.ready ? formatClock(module.video.durationSec) : `${formatClock(module.video.durationSec)} · ${sr.materials.videoLengthSoon}`]);
  return (
    <div>
      <PanelTitle>{sr.materials.inThisModule}</PanelTitle>
      {rows.length > 0 && (
        <div className="mt-2">
          <Rows rows={rows} />
        </div>
      )}
      {files.length > 0 && (
        <>
          <SubTitle>{sr.materials.forDownload}</SubTitle>
          <ul className="mt-2 divide-y divide-hairline">
            {files.map((f) => (
              <li key={f.id} className="flex gap-3 py-3 text-t5">
                <DocIcon className="size-5 shrink-0 text-ink-2" />
                {f.title}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Desna kolona za „Preuzimanja". */
export function DownloadsInfo({ files }: { files: TripDownloadStatus[] }) {
  const rows: [string, React.ReactNode][] = [
    [sr.materials.downloadsFiles, files.length],
    [sr.materials.downloadsPerFile, files[0]?.maxDownloads ?? 0],
  ];
  return (
    <div>
      <PanelTitle>{sr.materials.downloadsInfo}</PanelTitle>
      <div className="mt-2">
        <Rows rows={rows} />
      </div>
      <p className="mt-4 text-t5 text-ink-2">{sr.materials.pdfRefundNote}</p>
    </div>
  );
}
