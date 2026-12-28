import type { TripDownload, TripFact, TripModulePreview, TripModuleSummary } from "@/types";
import { sr } from "@/i18n/sr";
import { formatBytes, formatClock, formatMinutes } from "@/components/ui/format";
import { DocIcon, LockIcon, PlusIcon } from "@/components/ui/icons";
import { Markdown } from "@/components/trip/Markdown";
import { YouTubeEmbed } from "@/components/trip/YouTubeEmbed";
import { VideoSoon } from "@/components/materials/ModuleParts";
import { comingSoonLabel } from "@/components/materials/steps";

/**
 * Prodajna stranica blueprinta sa modulima: ključne činjenice, besplatni uvodni modul,
 * spisak zaključanih modula sa trajanjem, preuzimanja i „Uskoro".
 */

/** 6 ključnih činjenica: 2×3 na telefonu, 3×2 od tableta; vrednost krupno, napomena ispod. */
export function FactsGrid({ facts }: { facts: TripFact[] }) {
  return (
    <dl aria-label={sr.trip.factsLabel} className="panel grid grid-cols-2 gap-x-4 gap-y-6 p-6 md:grid-cols-3 md:gap-x-8 md:p-8">
      {facts.map((f) => (
        <div key={f.title} className="min-w-0">
          <dt className="text-t5 text-ink-2">{f.title}</dt>
          <dd className="mt-1">
            <span className="block text-t3 font-semibold tabular-nums md:text-d3">{f.value}</span>
            {f.note && <span className="mt-1 block text-t5 text-ink-2">{f.note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Besplatni uvodni modul: video (YouTube kad postoji, inače „Video stiže uskoro"), naslov i opis. */
export function FreeModule({ module, poster, tripTitle }: { module: TripModulePreview; poster: string; tripTitle: string }) {
  return (
    <div>
      {module.youtubeId ? (
        <YouTubeEmbed url={`https://www.youtube.com/watch?v=${module.youtubeId}`} title={tripTitle} poster={poster} />
      ) : (
        <VideoSoon poster={poster} priority={false} />
      )}
      <p className="mt-6 text-t5 font-semibold tracking-wide text-ink-2 uppercase tabular-nums">
        {module.label}
        {module.video ? ` · ${formatClock(module.video.durationSec)}` : ""}
      </p>
      <h3 className="mt-1 text-t3 font-semibold text-balance">{module.title}</h3>
      <div className="mt-3">
        <Markdown source={module.descriptionMd} />
      </div>
      <p className="mt-4 text-t5 text-ink-2">{sr.trip.freeModuleText}</p>
    </div>
  );
}

function ModuleRow({ m }: { m: TripModuleSummary }) {
  return (
    <li className="flex min-h-14 items-center gap-4 py-3">
      <span
        aria-hidden
        className="grid size-8 shrink-0 place-items-center rounded-full text-t5 font-semibold text-ink-2 tabular-nums shadow-[inset_0_0_0_1.5px_var(--ink-2)]"
      >
        {m.dayNumber ?? m.number}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-t5 text-ink-2">{m.label}</span>
        <span className="block text-t4 font-semibold text-balance">{m.title}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2 text-t5 text-ink-2 tabular-nums">
        {m.video && formatClock(m.video.durationSec)}
        {m.freePreview ? (
          <span className="text-ink">{sr.trip.free}</span>
        ) : (
          <>
            <LockIcon className="size-[18px]" />
            <span className="sr-only">{sr.trip.moduleLocked}</span>
          </>
        )}
      </span>
    </li>
  );
}

function GroupTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="mt-6 text-t5 font-semibold text-ink-2 first:mt-0">{children}</h3>;
}

/** Spisak svih modula (zaključani), preuzimanja i „Uskoro". */
export function ModuleOutline({
  modules,
  downloads,
  comingSoonMd,
}: {
  modules: TripModuleSummary[];
  downloads: TripDownload[];
  comingSoonMd: string | null;
}) {
  const seconds = modules.reduce((s, m) => s + (m.video?.durationSec ?? 0), 0);
  const prep = modules.filter((m) => m.group === "prep");
  const route = modules.filter((m) => m.group === "route");
  const soon = comingSoonLabel(comingSoonMd);
  return (
    <div>
      <p className="-mt-2 mb-4 text-t5 text-ink-2 tabular-nums">{sr.trip.modulesCount(modules.length, formatMinutes(seconds))}</p>
      {prep.length > 0 && (
        <>
          <GroupTitle>{sr.materials.groupPrep}</GroupTitle>
          <ol className="divide-y divide-hairline">
            {prep.map((m) => (
              <ModuleRow key={m.id} m={m} />
            ))}
          </ol>
        </>
      )}
      {(route.length > 0 || soon) && (
        <>
          <GroupTitle>{sr.materials.groupRoute}</GroupTitle>
          <ol className="divide-y divide-hairline">
            {route.map((m) => (
              <ModuleRow key={m.id} m={m} />
            ))}
            {soon && (
              <li className="flex min-h-14 items-center gap-4 py-3 text-ink-2">
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full shadow-[inset_0_0_0_1.5px_var(--hairline)]">
                  …
                </span>
                <span className="min-w-0 flex-1 text-t4">{sr.materials.comingSoonItem(soon)}</span>
              </li>
            )}
          </ol>
        </>
      )}

      {downloads.length > 0 && (
        <section className="mt-8 border-t border-hairline pt-6">
          <h3 className="text-t4 font-semibold">{sr.trip.downloadsTitle(downloads.length)}</h3>
          <p className="mt-1 text-t5 text-ink-2">{sr.trip.downloadsText}</p>
          <ul className="mt-2 divide-y divide-hairline">
            {downloads.map((d) => (
              <li key={d.id} className="flex items-center gap-4 py-3">
                <DocIcon className="size-6 shrink-0 text-ink-2" />
                <span className="min-w-0 flex-1 text-t4">{d.title}</span>
                {d.sizeBytes ? <span className="shrink-0 text-t5 text-ink-2 tabular-nums">{formatBytes(d.sizeBytes)}</span> : null}
              </li>
            ))}
          </ul>
        </section>
      )}

      {comingSoonMd && (
        <section className="mt-8 border-t border-hairline pt-6">
          <h3 className="text-t4 font-semibold">{sr.trip.comingSoonTitle}</h3>
          <div className="mt-2">
            <Markdown source={comingSoonMd} />
          </div>
        </section>
      )}
    </div>
  );
}

function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group border-t border-hairline">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-t4 font-semibold [&::-webkit-details-marker]:hidden">
        {title}
        <PlusIcon className="size-5 shrink-0 text-ink-2 transition-transform group-open:rotate-45 motion-reduce:transition-none" />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

/** Telefon: moduli i PDF-ovi u dva reda koja se otvaraju na dodir. */
export function PhoneOutline({ modules, downloads, comingSoonMd }: { modules: TripModuleSummary[]; downloads: TripDownload[]; comingSoonMd: string | null }) {
  const seconds = modules.reduce((s, m) => s + (m.video?.durationSec ?? 0), 0);
  const soon = comingSoonLabel(comingSoonMd);
  return (
    <div className="mt-4 border-b border-hairline">
      <Fold title={sr.trip.allModules(modules.length, formatMinutes(seconds))}>
        <ol className="divide-y divide-hairline">
          {modules.map((m) => (
            <ModuleRow key={m.id} m={m} />
          ))}
        </ol>
        {soon && <p className="border-t border-hairline pt-3 text-t5 text-ink-2">{sr.materials.comingSoonItem(soon)}</p>}
      </Fold>
      {downloads.length > 0 && (
        <Fold title={sr.trip.downloadsTitle(downloads.length)}>
          <ul className="divide-y divide-hairline">
            {downloads.map((d) => (
              <li key={d.id} className="flex items-center gap-4 py-3 text-t4">
                <DocIcon className="size-6 shrink-0 text-ink-2" />
                {d.title}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-t5 text-ink-2">{sr.trip.downloadsText}</p>
        </Fold>
      )}
    </div>
  );
}
