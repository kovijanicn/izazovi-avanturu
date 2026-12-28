"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { TripMaterialsOverview } from "@/types";
import { sr } from "@/i18n/sr";
import { CheckIcon, ChevronRightIcon, DownloadIcon } from "@/components/ui/icons";
import { btnPrimary } from "@/components/ui/button";
import { countLabel, formatKm } from "@/components/ui/format";
import type { MaterialsTrip } from "./MaterialsShell";
import { nextStep, type Stage, type Step, type StepId } from "./steps";

/** Mere puta na mapi (px). Put krivuda između ovih x položaja, stanica po stanica. */
const SWAY = [46, 84, 106, 84];
const ROAD_W = 152;
const ROW = 120;
const SIGN = 108;
const STEPS_WORD = ["korak", "koraka", "koraka"] as const;

type Stop = { step: Step; x: number; y: number };

const minutes = (sec: number) => Math.max(1, Math.round(sec / 60));

/** Naziv stanice i jedan kratak red ispod njega. */
export function stopText(step: Step, m: TripMaterialsOverview): { title: string; sub: string } {
  if (step.kind === "prep") return { title: sr.materials.stepPrepTitle, sub: sr.materials.stepPrepSub };
  if (step.kind === "route") return { title: sr.materials.stepRoute, sub: sr.materials.stepRouteSub };
  if (step.kind === "downloads") return { title: sr.materials.stepDownloads, sub: sr.materials.stepDownloadsSub(m.downloads.length) };
  const day = step.kind === "day" ? step.day : m.days.find((d) => d.dayNumber === step.module.dayNumber);
  if (day) {
    const way = `${day.routeFrom} → ${day.routeTo}`;
    return { title: sr.materials.stepDay(day.dayNumber), sub: day.distanceKm ? `${way}, ${formatKm(day.distanceKm)}` : way };
  }
  if (step.kind === "module")
    return { title: step.module.title, sub: step.module.video ? sr.materials.stopVideo(minutes(step.module.video.durationSec)) : step.module.label };
  return { title: step.day.title, sub: "" };
}

function stopPhoto(step: Step, i: number, trip: MaterialsTrip): string {
  if (step.kind === "module" && step.module.posterUrl) return step.module.posterUrl;
  return trip.gallery.length && i > 0 ? trip.gallery[(i - 1) % trip.gallery.length] : trip.coverImage;
}

/** Potpisana slika sa našeg servera ima i malu verziju (ceo original je i do 800 KB). */
const small = (src: string) => (src.startsWith("/api/assets/") ? `${src}&w=240` : src);

/**
 * Mapa vodiča: prvo što kupac vidi. Put vodi kroz stanice u dve celine („Kod kuće", „Na putu"), a uvek je
 * istaknut samo jedan sledeći korak. Pređeni deo puta je obojen; posle „Gotovo" produži se do sledeće stanice.
 */
export function GuideMap({
  m,
  trip,
  stages,
  done,
  ready,
  arrivedFrom,
  comingSoon,
  downloadsHref,
}: {
  m: TripMaterialsOverview;
  trip: MaterialsTrip;
  stages: Stage[];
  done: ReadonlySet<StepId>;
  /** Napredak je pročitan (do tada nema dugmeta, da se tekst ne menja pred očima). */
  ready: boolean;
  /** Korak koji je upravo završen: odatle se put produžava. */
  arrivedFrom: StepId | null;
  comingSoon: string | null;
  downloadsHref: string | null;
}) {
  const all = stages.flatMap((s) => s.steps);
  const next = nextStep(all, done);
  const started = all.some((s) => done.has(s.id));

  // Položaji: znak celine, pa njene stanice.
  const signs: { stage: Stage; y: number }[] = [];
  const stops: Stop[] = [];
  let y = 0;
  for (const stage of stages) {
    signs.push({ stage, y });
    y += SIGN;
    for (const step of stage.steps) {
      stops.push({ step, x: SWAY[stops.length % SWAY.length], y: y + ROW / 2 });
      y += ROW;
    }
  }
  const soon = comingSoon ? { x: SWAY[stops.length % SWAY.length], y: y + ROW / 2 } : null;
  if (soon) y += ROW;
  const height = y;

  const points = soon ? [...stops, soon] : stops;
  const path = points
    .map((p, i) => {
      if (i === 0) return `M${p.x} ${p.y}`;
      const a = points[i - 1];
      const mid = (a.y + p.y) / 2;
      return `C${a.x} ${mid} ${p.x} ${mid} ${p.x} ${p.y}`;
    })
    .join("");

  const yOf = (id: StepId | undefined) => stops.find((s) => s.step.id === id)?.y;
  const target = next ? (yOf(next.id) ?? 0) : (stops.at(-1)?.y ?? 0);
  const [start, setStart] = useState<number | null>(() => (arrivedFrom ? (yOf(arrivedFrom) ?? null) : null));
  const nextRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (start === null) return;
    nextRef.current?.scrollIntoView({ block: "center" });
    const t = setTimeout(() => setStart(null), 250);
    return () => clearTimeout(t);
  }, [start]);
  const reached = start ?? target;

  const road = (stroke: string, width: number, dash?: string) => (
    <path d={path} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
  );

  const nextText = next ? stopText(next, m) : null;
  const nextIndex = next ? all.indexOf(next) : 0;
  const action = ready && (
    <>
      {next && nextText ? (
        <>
          <p className="text-t5 text-ink-2">{started ? sr.materials.mapNext : sr.materials.mapFirst}</p>
          <p className="truncate text-t4 font-semibold lg:mt-1 lg:text-d3 lg:whitespace-normal">{nextText.title}</p>
          <p className="hidden text-t4 text-ink-2 lg:mt-1 lg:block">{nextText.sub}</p>
          <Link href={next.href} scroll={false} className={`${btnPrimary} mt-2 h-12 w-full lg:mt-5 lg:h-14`}>
            {started ? sr.materials.mapContinue : sr.materials.mapStart}
          </Link>
        </>
      ) : (
        <p className="py-2 text-center text-t4 font-semibold lg:text-left">{sr.materials.finished}</p>
      )}
    </>
  );

  return (
    <div className="mx-auto grid max-w-[1080px] px-5 pt-6 pb-40 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-20 lg:px-10 lg:pt-12 lg:pb-24">
      <div className="min-w-0">
        <h1 className="text-t2 font-semibold text-balance lg:text-d2">{sr.materials.mapTitle}</h1>
        <p className="mt-2 max-w-[520px] text-t4 text-ink-2">{sr.materials.mapIntro}</p>
        {m.isExample && <p className="mt-2 text-t5 text-ink-2">{sr.materials.exampleNote}</p>}

        <div className="relative mt-4" style={{ height }}>
          <svg aria-hidden width={ROAD_W} height={height} className="absolute top-0 left-0">
            {road("var(--fill-2)", 16)}
          </svg>
          <div
            aria-hidden
            className="absolute top-0 left-0 overflow-hidden transition-[height] duration-1000 ease-out motion-reduce:transition-none"
            style={{ height: reached, width: ROAD_W }}
          >
            <svg width={ROAD_W} height={height}>
              {road("var(--accent)", 16)}
            </svg>
          </div>
          <svg aria-hidden width={ROAD_W} height={height} className="absolute top-0 left-0">
            {road("var(--bg)", 2, "8 12")}
          </svg>

          {signs.map(({ stage, y }) => {
            const left = stage.steps.filter((s) => !done.has(s.id)).length;
            return (
              <div key={stage.id} className="absolute inset-x-0 flex flex-col justify-center bg-bg" style={{ top: y, height: SIGN - 12 }}>
                <h2 className="text-t3 font-semibold lg:text-d3">{sr.materials.stage[stage.id]}</h2>
                <p className="text-t5 text-ink-2">
                  {left === 0 ? sr.materials.stageDone : stage.id === "home" ? `${sr.materials.stageSub.home} ${countLabel(stage.steps.length, STEPS_WORD)}.` : sr.materials.stageSub.road}
                </p>
              </div>
            );
          })}

          <ol>
            {stops.map(({ step, x, y }, i) => {
              const isDone = done.has(step.id);
              const isNext = ready && step === next;
              const { title, sub } = stopText(step, m);
              const photo = small(stopPhoto(step, i, trip));
              return (
                <li key={step.id} ref={isNext ? nextRef : undefined} className="absolute inset-x-0" style={{ top: y - ROW / 2, height: ROW }}>
                  <Link
                    href={step.href}
                    scroll={false}
                    aria-current={isNext ? "step" : undefined}
                    className="group flex h-full items-center gap-4 rounded-[var(--radius-inner)]"
                    style={{ paddingLeft: x - 38 }}
                  >
                    <span
                      className={`relative size-[76px] shrink-0 rounded-full transition-shadow duration-500 ${
                        isNext ? "shadow-[0_0_0_4px_var(--bg),0_0_0_9px_var(--accent)]" : "shadow-[0_0_0_4px_var(--bg)]"
                      }`}
                    >
                      <Image
                        src={photo}
                        alt=""
                        fill
                        sizes="76px"
                        unoptimized={photo.includes("?")}
                        className="rounded-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                      />
                      {isDone && (
                        <span className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full bg-ink text-bg shadow-[0_0_0_3px_var(--bg)]">
                          <CheckIcon className="size-[18px]" />
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1 pl-1">
                      <span className="block text-t4 leading-snug font-semibold text-balance group-hover:underline group-hover:underline-offset-4">
                        {title}
                        {isDone && <span className="sr-only">, {sr.materials.stepDone}</span>}
                      </span>
                      <span className="mt-0.5 block text-t5 text-ink-2">{sub}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
            {soon && comingSoon && (
              <li className="absolute inset-x-0 flex items-center gap-4" style={{ top: soon.y - ROW / 2, height: ROW, paddingLeft: soon.x - 38 }}>
                <span aria-hidden className="size-[76px] shrink-0 rounded-full border-2 border-dashed border-ink-2 bg-bg shadow-[0_0_0_4px_var(--bg)]" />
                <span className="min-w-0 flex-1 pl-1 text-ink-2">
                  <span className="block text-t4 font-semibold">{comingSoon}</span>
                  <span className="mt-0.5 block text-t5">{sr.materials.comingSoonSub}</span>
                </span>
              </li>
            )}
          </ol>
        </div>

        {downloadsHref && (
          <Link
            href={downloadsHref}
            scroll={false}
            className="mt-8 flex min-h-16 items-center gap-4 border-y border-hairline py-3 text-t4 font-semibold hover:underline hover:underline-offset-4"
          >
            <DownloadIcon className="size-6 shrink-0 text-ink-2" />
            <span className="flex-1">{sr.materials.mapDownloads(m.downloads.length)}</span>
            <ChevronRightIcon className="size-5 shrink-0 text-ink-2" />
          </Link>
        )}
      </div>

      {/* Računar: sledeći korak stoji sa strane i prati listanje. */}
      <aside className="hidden lg:block">
        <div className="sticky top-[calc(var(--safe-top)+112px)]">
          {ready && next && (
            <div className="relative mb-6 aspect-[4/3] overflow-hidden rounded-[var(--radius-panel)] bg-fill">
              <Image
                key={next.id}
                src={stopPhoto(next, nextIndex, trip)}
                alt=""
                fill
                sizes="380px"
                unoptimized={stopPhoto(next, nextIndex, trip).includes("?")}
                className="object-cover"
              />
            </div>
          )}
          {action}
        </div>
      </aside>

      {/* Telefon i tablet: sledeći korak je uvek pri ruci. */}
      {ready && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-bg px-5 pt-3 pb-[calc(var(--safe-bottom)+14px)] lg:hidden">
          <div className="mx-auto max-w-[480px]">{action}</div>
        </div>
      )}
    </div>
  );
}
