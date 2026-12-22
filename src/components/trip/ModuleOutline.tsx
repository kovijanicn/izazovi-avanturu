import type { TripDownload, TripFact, TripModulePreview, TripModuleSummary } from "@/types";
import type { TripExtras } from "@/content/trip-extras";
import { sr } from "@/i18n/sr";
import { formatBytes, formatClock } from "@/components/ui/format";
import { Blaze } from "@/components/ui/Blaze";
import { Markdown } from "@/components/trip/Markdown";
import { YouTubeEmbed } from "@/components/trip/YouTubeEmbed";
import { comingSoonLabel } from "@/components/materials/steps";

/** Prodajna stranica blueprinta sa modulima: činjenice, besplatni modul, putna knjiga, pripreme i PDF-ovi. */

/** Ključne činjenice kao tehnički list: naziv levo, vrednost desno krupno, napomena ispod naziva. */
export function FactsGrid({ facts }: { facts: TripFact[] }) {
  return (
    <dl aria-label={sr.trip.factsLabel} className="grid border-t border-hairline md:grid-cols-2 md:gap-x-10">
      {facts.map((f) => (
        <div key={f.title} className="flex items-center justify-between gap-4 border-b border-hairline py-3">
          <dt className="min-w-0">
            <span className="block text-t4 font-semibold">{f.title}</span>
            {f.note && <span className="block text-t5 text-ink-2">{f.note}</span>}
          </dt>
          <dd className="shrink-0 font-display text-[34px] leading-none font-extrabold">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Besplatni uvodni modul (samo kad YouTube snimak postoji). */
export function FreeModule({ module, youtubeId, poster, tripTitle }: { module: TripModulePreview; youtubeId: string; poster: string; tripTitle: string }) {
  return (
    <div>
      <YouTubeEmbed url={`https://www.youtube.com/watch?v=${youtubeId}`} title={tripTitle} poster={poster} />
      <h3 className="mt-5 text-t3 font-bold">{module.title}</h3>
      <div className="mt-2">
        <Markdown source={module.descriptionMd} />
      </div>
      <p className="mt-3 text-t5 text-ink-2">{sr.trip.freeModuleText}</p>
    </div>
  );
}

function Duration({ m }: { m: TripModuleSummary }) {
  return (
    <span className="shrink-0 text-right text-t5 text-ink-2 tabular-nums">
      {m.video && formatClock(m.video.durationSec)}
      {m.freePreview && <span className="block font-semibold text-ink">{sr.trip.free}</span>}
    </span>
  );
}

/** Tačka na ruti: kilometar, markacija i ime mesta. */
function Stop({ km, name, muted = false }: { km: number; name: string; muted?: boolean }) {
  return (
    <li className="relative grid grid-cols-[4.75rem_1.75rem_minmax(0,1fr)] items-center gap-x-3">
      <span className="text-right text-t5 font-semibold text-ink-2">{sr.trip.roadbookKm(km)}</span>
      {muted ? (
        <span aria-hidden className="size-7 rounded-full bg-bg shadow-[inset_0_0_0_3px_var(--ink-2)]" />
      ) : (
        <Blaze className="size-7" />
      )}
      <span className="font-display text-[34px] leading-none font-extrabold">{name}</span>
    </li>
  );
}

/** Etapa između dve tačke: puna linija = snimljeno, isprekidana = stiže. */
function Leg({ dashed = false, children }: { dashed?: boolean; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[4.75rem_1.75rem_minmax(0,1fr)] gap-x-3">
      <span />
      <span aria-hidden className={`mx-auto border-l-[3px] ${dashed ? "border-dashed border-ink-2" : "border-accent"}`} />
      <div className="py-4">{children}</div>
    </li>
  );
}

function Roadbook({ extras, days, soonMd }: { extras: TripExtras; days: TripModuleSummary[]; soonMd: string | null }) {
  const soon = comingSoonLabel(soonMd);
  const [start, ...ends] = extras.stops;
  return (
    <ol>
      <Stop {...start} />
      {ends.map((stop, i) => {
        const day = days[i];
        return [
          <Leg key={`leg-${stop.km}`}>
            {day && (
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-t4 font-bold">{day.label}</p>
                  <p className="text-t5 text-ink-2">{day.title}</p>
                </div>
                <Duration m={day} />
              </div>
            )}
          </Leg>,
          <Stop key={stop.km} {...stop} />,
        ];
      })}
      {extras.finish && (
        <>
          <Leg dashed>
            <p className="text-t4 font-bold">{soon ? sr.materials.comingSoonItem(soon) : sr.trip.comingSoonTitle}</p>
            <p className="max-w-[480px] text-t5 text-ink-2">{soonMd ?? sr.trip.roadbookSoon}</p>
          </Leg>
          <Stop {...extras.finish} muted />
        </>
      )}
    </ol>
  );
}

function ModuleRows({ items }: { items: TripModuleSummary[] }) {
  return (
    <ol className="border-t border-hairline">
      {items.map((m) => (
        <li key={m.id} className="flex items-start justify-between gap-4 border-b border-hairline py-3">
          <span className="min-w-0">
            <span className="block text-t4 font-semibold">{m.title}</span>
            <span className="block text-t5 text-ink-2">{m.label}</span>
          </span>
          <Duration m={m} />
        </li>
      ))}
    </ol>
  );
}

/**
 * Sadržaj blueprinta: ruta kao putna knjiga (ako su tačke unete), pa poglavlja pre polaska, pa PDF-ovi.
 * Bez putne knjige dani idu kao običan spisak.
 */
export function ModuleOutline({
  modules,
  downloads,
  comingSoonMd,
  extras,
}: {
  modules: TripModuleSummary[];
  downloads: TripDownload[];
  comingSoonMd: string | null;
  extras?: TripExtras;
}) {
  const days = modules.filter((m) => m.dayNumber !== null);
  const route = modules.filter((m) => m.group === "route");
  const roadbook = extras !== undefined && extras.stops.length === days.length + 1 && days.length > 0;
  // Uz putnu knjigu dani su već na liniji, pa u spisak idu samo ostala poglavlja.
  const chapters = roadbook ? modules.filter((m) => m.dayNumber === null) : modules.filter((m) => m.group === "prep");
  const sub = "mb-3 text-t3 font-bold md:text-d3";
  return (
    <div className="space-y-12">
      {roadbook ? (
        <Roadbook extras={extras} days={days} soonMd={comingSoonMd} />
      ) : (
        route.length > 0 && <ModuleRows items={route} />
      )}
      {chapters.length > 0 && (
        <section>
          <h3 className={sub}>{sr.trip.prepTitle}</h3>
          <ModuleRows items={chapters} />
        </section>
      )}
      {downloads.length > 0 && (
        <section>
          <h3 className={sub}>{sr.trip.downloadsTitle(downloads.length)}</h3>
          <ul className="border-t border-hairline">
            {downloads.map((d) => (
              <li key={d.id} className="flex items-baseline justify-between gap-4 border-b border-hairline py-3">
                <span className="min-w-0 text-t4 font-semibold">{d.title}</span>
                {d.sizeBytes ? <span className="shrink-0 text-t5 text-ink-2 tabular-nums">{formatBytes(d.sizeBytes)}</span> : null}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-t5 text-ink-2">{sr.trip.downloadsText}</p>
        </section>
      )}
      {comingSoonMd && !roadbook && (
        <section>
          <h3 className={sub}>{sr.trip.comingSoonTitle}</h3>
          <Markdown source={comingSoonMd} />
        </section>
      )}
    </div>
  );
}
