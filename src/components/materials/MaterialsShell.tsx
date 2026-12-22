"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { LockedError, MaterialsProgress, TripDayContent, TripMaterialsOverview, TripModuleContent } from "@/types";
import { sr } from "@/i18n/sr";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, ListIcon } from "@/components/ui/icons";
import { btnPrimary, btnSecondary } from "@/components/ui/button";
import { useToast } from "@/components/ui/Toast";
import { Markdown } from "@/components/trip/Markdown";
import { BudgetTable } from "./BudgetTable";
import { PackingList } from "./PackingList";
import { MaterialsMap } from "./MaterialsMap";
import { LockScreen } from "./LockScreen";
import { PdfDownload } from "./PdfDownload";
import { Watermark } from "./Watermark";
import { RouteMap } from "./RouteMap";
import { StepVideo } from "./StepVideo";
import { DayInfo, DownloadsInfo, ModuleInfo, PrepInfo, RouteInfo } from "./StepInfo";
import { StepsList, StepsSheet, stepName } from "./StepsList";
import { DownloadList, ModuleResources, ModuleVideo } from "./ModuleParts";
import { materialsFetch } from "./api";
import {
  buildSteps,
  comingSoonLabel,
  countDone,
  materialsBase,
  mergeProgress,
  parseProgress,
  progressKey,
  progressPayload,
  stepFromPath,
  toggleDone,
  withLast,
  type Progress,
} from "./steps";

/** Koliko se čeka server pre nego što koren otvori korak samo iz localStorage-a. */
const PROGRESS_FETCH_TIMEOUT_MS = 4000;
/** Odlaganje upisa napretka na server (više izmena zaredom → jedan zahtev). */
const PROGRESS_SAVE_DELAY_MS = 800;

export type MaterialsTrip = {
  slug: string;
  title: string;
  coverImage: string;
  gallery: string[];
};

type DayState = { status: "loading" } | { status: "error" } | { status: "ready"; content: TripDayContent };
type ModuleState = { status: "loading" } | { status: "error" } | { status: "ready"; content: TripModuleContent };

/** Saveti stižu sa tekstom dana (`/day/[n]`), ne iz pregleda. */
const dayTips = (state: DayState | undefined) => (state?.status === "ready" ? (state.content.day.tipsMd ?? null) : null);

/** Dugmad za kretanje kroz korake (bez spajanja klasa: svaka veličina je zadata samo jednom). */
const navBase = "inline-flex shrink-0 items-center justify-center rounded-[var(--radius-control)] font-semibold whitespace-nowrap transition-colors";
const toneAccent = "bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-pressed";
const toneFill = "bg-fill text-ink hover:bg-fill-2 active:bg-fill-2";

/** Bočna dugmad donje trake: uža, da primarno dugme u sredini stane i na 360 px. */
const barSide =
  "inline-flex h-12 shrink-0 items-center justify-center gap-1 rounded-[var(--radius-control)] bg-fill px-3 text-t5 font-semibold text-ink transition-colors hover:bg-fill-2";

const iconCircle =
  "grid size-12 shrink-0 place-items-center rounded-[var(--radius-control)] text-ink transition-colors hover:bg-fill";

/**
 * Platforma materijala: koraci „Pre puta", „Dan 1…N", „Cela ruta", svaki na svom URL-u.
 * Desktop: 3 kolone (koraci · sadržaj · „Šta danas radiš"); tablet: 2 kolone; telefon: jedno ispod drugog,
 * „Svi koraci" u sheet-u i lepljiva donja traka. Tekst dana stiže dan po dan (`/day/[n]`, keš u memoriji).
 * 423 sa bilo kog poziva prebacuje na ekran za otključavanje.
 */
export function MaterialsShell({
  materials,
  trip,
  userId,
  initialLock = null,
  children,
}: {
  materials: TripMaterialsOverview | null;
  trip: MaterialsTrip;
  userId: string;
  initialLock?: LockedError | null;
  children?: React.ReactNode;
}) {
  const [lock, setLock] = useState<LockedError | null>(initialLock);
  const onLocked = useCallback((l: LockedError) => setLock(l), []);
  const m = materials;
  const isEmpty =
    !m ||
    (m.days.length === 0 &&
      m.places.length === 0 &&
      m.videos.length === 0 &&
      m.budget.length === 0 &&
      m.packing.length === 0 &&
      m.modules.length === 0 &&
      m.downloads.length === 0);

  if (lock || !m || isEmpty) {
    return (
      <main className="min-h-dvh bg-bg">
        <Header title={trip.title} />
        {lock ? (
          <LockScreen lock={lock} />
        ) : (
          <div className="mx-auto max-w-[560px] px-4 py-20 text-center">
            <h1 className="text-t2 font-semibold text-balance">{sr.materials.emptyTitle}</h1>
            <p className="mt-3 text-t4 text-ink-2">{sr.materials.emptyText}</p>
            <Link href={`/trip/${trip.slug}`} className={`${btnPrimary} mt-8`}>
              {sr.materials.forbiddenCta}
            </Link>
          </div>
        )}
        {children}
      </main>
    );
  }

  return (
    <Steps m={m} trip={trip} userId={userId} onLocked={onLocked}>
      {children}
    </Steps>
  );
}

function Header({ title, progress }: { title: string; progress?: { done: number; total: number } }) {
  const pct = progress ? Math.round((progress.done / Math.max(1, progress.total)) * 100) : 0;
  return (
    <header className="bar sticky top-0 z-30 pt-[var(--safe-top)] border-b border-hairline">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-2 px-2 md:h-[72px] md:gap-4 md:px-6">
        <Link
          href="/account"
          className="inline-flex h-12 shrink-0 items-center gap-1 rounded-[var(--radius-control)] pr-4 pl-2 text-t4 font-semibold text-ink transition-colors hover:bg-fill"
        >
          <ChevronLeftIcon className="size-5" />
          <span className="lg:hidden">{sr.materials.backShort}</span>
          <span className="hidden lg:inline">{sr.materials.back}</span>
        </Link>
        <p className="min-w-0 flex-1 truncate text-t4 font-semibold md:border-l md:border-hairline md:pl-4">{title}</p>
        {progress && (
          <div className="hidden w-[240px] shrink-0 md:block">
            <p className="text-t5 text-ink-2 tabular-nums">{sr.materials.progress(progress.done, progress.total)}</p>
            <ProgressBar pct={pct} label={sr.materials.progress(progress.done, progress.total)} />
          </div>
        )}
        <ThemeToggle className={iconCircle} />
      </div>
      {progress && (
        <div className="flex items-center gap-3 px-4 pb-3 md:hidden">
          <ProgressBar pct={pct} label={sr.materials.progress(progress.done, progress.total)} />
          <p className="shrink-0 text-t5 text-ink-2 tabular-nums">{sr.materials.progressShort(progress.done, progress.total)}</p>
        </div>
      )}
    </header>
  );
}

function ProgressBar({ pct, label }: { pct: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className="mt-1 h-2 w-full overflow-hidden bg-fill"
    >
      <div className="h-full origin-left bg-accent transition-transform duration-500" style={{ transform: `scaleX(${pct / 100})` }} />
    </div>
  );
}

function Steps({
  m,
  trip,
  userId,
  onLocked,
  children,
}: {
  m: TripMaterialsOverview;
  trip: MaterialsTrip;
  userId: string;
  onLocked: (l: LockedError) => void;
  children?: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const steps = useMemo(
    () => buildSteps(m.slug, m.days, m.places.length > 0, m.modules, m.downloads.length > 0),
    [m.slug, m.days, m.places.length, m.modules, m.downloads.length],
  );
  const comingSoon = comingSoonLabel(m.comingSoonMd);
  const found = stepFromPath(pathname, m.slug, steps);
  const step = found && found !== "unknown" ? found : null;
  const index = step ? steps.indexOf(step) : -1;
  const prev = index > 0 ? steps[index - 1] : null;
  const next = index >= 0 && index < steps.length - 1 ? steps[index + 1] : null;

  // Napredak: odmah iz localStorage-a (posle hidratacije), pa spojen sa serverom (unija pređenih,
  // noviji poslednji korak). Upis ide u localStorage odmah, a na server sa odlaganjem; greške servera su tihe.
  const key = progressKey(userId, m.slug);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [synced, setSynced] = useState(false);
  const [resumed, setResumed] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const closeSheet = useCallback(() => setSheet(false), []);
  const progressUrl = `/api/materials/${encodeURIComponent(m.slug)}/progress`;
  const sentRef = useRef<string | null>(null);

  const persist = useCallback(
    (p: Progress) => {
      try {
        localStorage.setItem(key, JSON.stringify(p));
      } catch {
        // privatni režim: važi do osvežavanja
      }
    },
    [key],
  );

  useEffect(() => {
    let local: Progress;
    try {
      local = parseProgress(localStorage.getItem(key), localStorage.getItem(`ia_day_${m.slug}`));
    } catch {
      local = parseProgress(null);
    }
    setProgress(local);
    setSynced(false);

    let alive = true;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), PROGRESS_FETCH_TIMEOUT_MS);
    void fetch(progressUrl, { cache: "no-store", signal: ctrl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<MaterialsProgress>) : null))
      .catch(() => null)
      .then((server) => {
        clearTimeout(timer);
        if (!alive) return;
        if (server && Array.isArray(server.completed)) {
          sentRef.current = JSON.stringify({ completed: server.completed, lastStep: server.lastStep });
          setProgress((current) => {
            const merged = mergeProgress(current ?? local, server);
            persist(merged);
            return merged;
          });
        }
        setSynced(true);
      });
    return () => {
      alive = false;
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [key, m.slug, progressUrl, persist]);

  const save = useCallback(
    (p: Progress) => {
      setProgress(p);
      persist(p);
    },
    [persist],
  );

  // Upis na server: posle spajanja, sa odlaganjem, samo kad se nešto promenilo. Pri napuštanju strane odmah.
  const payload = progress && synced ? JSON.stringify(progressPayload(progress, steps)) : null;
  useEffect(() => {
    if (!payload || payload === sentRef.current) return;
    const send = () => {
      if (sentRef.current === payload) return;
      sentRef.current = payload;
      void fetch(progressUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      })
        .then((r) => {
          if (!r.ok) sentRef.current = null;
        })
        .catch(() => {
          sentRef.current = null;
        });
    };
    const timer = setTimeout(send, PROGRESS_SAVE_DELAY_MS);
    window.addEventListener("pagehide", send);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", send);
    };
  }, [payload, progressUrl]);

  // Koren → poslednji korak („Nastavljaš gde si stao") ili prvi korak. Nepostojeći korak → prvi korak.
  // Koren čeka spojen napredak (ili istek čekanja), da „Nastavi gde si stao" važi i sa drugog uređaja.
  useEffect(() => {
    if (!progress) return;
    if (found === "unknown") {
      router.replace(steps[0]?.href ?? `${materialsBase(m.slug)}/priprema`, { scroll: false });
    } else if (found === null) {
      if (!synced) return;
      const last = steps.find((s) => s.id === progress.last);
      if (last && last !== steps[0]) setResumed(stepName(last));
      router.replace((last ?? steps[0]).href, { scroll: false });
    }
  }, [found, progress, synced, steps, router, m.slug]);

  // Pamti poslednji otvoren korak.
  const stepId = step?.id ?? null;
  useEffect(() => {
    if (!progress || !stepId || progress.last === stepId) return;
    save(withLast(progress, stepId));
  }, [stepId, progress, save]);

  // Promena koraka: na vrh strane i fokus na naslov (ne pri prvom učitavanju).
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstStep = useRef<string | null>(null);
  useEffect(() => {
    if (!stepId) return;
    if (firstStep.current === null) {
      firstStep.current = stepId;
      return;
    }
    if (firstStep.current === stepId) return;
    firstStep.current = stepId;
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [stepId]);

  // Tekst dana: učitava se tek kad se dan otvori (jednom; posle greške samo na „Pokušaj ponovo").
  const [days, setDays] = useState<Record<number, DayState>>({});
  const [attempt, setAttempt] = useState(0);
  const dayNumber = step?.kind === "day" ? step.day.dayNumber : null;
  useEffect(() => {
    if (dayNumber === null) return;
    if (days[dayNumber] && days[dayNumber].status !== "loading") return;
    let alive = true;
    setDays((prev) => ({ ...prev, [dayNumber]: { status: "loading" } }));
    void materialsFetch<TripDayContent>(`/api/materials/${encodeURIComponent(m.slug)}/day/${dayNumber}`).then((r) => {
      if (!alive) return;
      if (r.ok) setDays((prev) => ({ ...prev, [dayNumber]: { status: "ready", content: r.data } }));
      else if ("locked" in r) onLocked(r.locked);
      else setDays((prev) => ({ ...prev, [dayNumber]: { status: "error" } }));
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `days` namerno nije zavisnost (keš)
  }, [dayNumber, m.slug, attempt, onLocked]);

  // Tekst modula: isto, tek kad se modul otvori (`/module/[id]`), keš u memoriji stranice.
  const [mods, setMods] = useState<Record<string, ModuleState>>({});
  const moduleId = step?.kind === "module" ? step.module.id : null;
  useEffect(() => {
    if (moduleId === null) return;
    if (mods[moduleId] && mods[moduleId].status !== "loading") return;
    let alive = true;
    setMods((prev) => ({ ...prev, [moduleId]: { status: "loading" } }));
    void materialsFetch<TripModuleContent>(
      `/api/materials/${encodeURIComponent(m.slug)}/module/${encodeURIComponent(moduleId)}`,
    ).then((r) => {
      if (!alive) return;
      if (r.ok) setMods((prev) => ({ ...prev, [moduleId]: { status: "ready", content: r.data } }));
      else if ("locked" in r) onLocked(r.locked);
      else setMods((prev) => ({ ...prev, [moduleId]: { status: "error" } }));
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `mods` namerno nije zavisnost (keš)
  }, [moduleId, m.slug, attempt, onLocked]);

  // Preostala preuzimanja po fajlu (dugmad ispod videa i korak „Preuzimanja" dele isto stanje).
  const [left, setLeftState] = useState<Record<string, number>>(() =>
    Object.fromEntries(m.downloads.map((d) => [d.id, d.downloadsLeft])),
  );
  const setLeft = useCallback((id: string, n: number) => setLeftState((prev) => ({ ...prev, [id]: n })), []);

  const retry = () => {
    if (moduleId !== null) {
      setMods((prev) => {
        const copy = { ...prev };
        delete copy[moduleId];
        return copy;
      });
      setAttempt((a) => a + 1);
      return;
    }
    if (dayNumber === null) return;
    setDays((prev) => {
      const copy = { ...prev };
      delete copy[dayNumber];
      return copy;
    });
    setAttempt((a) => a + 1);
  };

  const done = useMemo(() => new Set(progress?.done ?? []), [progress]);
  const doneCount = progress ? countDone(progress, steps) : 0;
  const isDone = step ? done.has(step.id) : false;

  const mark = () => {
    if (!step || !progress) return;
    if (isDone) {
      save(toggleDone(progress, step.id, false));
      toast.show({ title: sr.materials.unmarked });
      return;
    }
    const nextProgress = toggleDone(progress, step.id, true);
    save(nextProgress);
    if (next) router.push(next.href, { scroll: false });
    else if (countDone(nextProgress, steps) === steps.length) toast.show({ title: sr.materials.finished });
  };

  const header = <Header title={trip.title} progress={{ done: doneCount, total: steps.length }} />;

  if (!step) {
    return (
      <main className="min-h-dvh bg-bg">
        {header}
        <StepSkeleton />
        {children}
      </main>
    );
  }

  const label =
    step.kind === "day"
      ? sr.materials.stepDayOf(step.day.dayNumber, m.days.length)
      : step.kind === "prep"
        ? sr.materials.stepPrep
        : step.kind === "module"
          ? step.module.label
          : step.kind === "downloads"
            ? sr.materials.stepDownloadsLabel
            : sr.materials.stepRoute;
  const title =
    step.kind === "day"
      ? step.day.title
      : step.kind === "prep"
        ? sr.materials.stepPrepTitle
        : step.kind === "module"
          ? step.module.title
          : step.kind === "downloads"
            ? sr.materials.stepDownloadsTitle
            : sr.materials.stepRouteTitle;
  const stepDayNumber = step.kind === "day" ? step.day.dayNumber : step.kind === "module" ? step.module.dayNumber : null;
  const dayPlaces = stepDayNumber !== null ? m.places.filter((p) => p.dayNumber === stepDayNumber) : [];
  const moduleDay = step.kind === "module" && stepDayNumber !== null ? m.days.find((d) => d.dayNumber === stepDayNumber) : undefined;
  // PDF-ovi uz modul: dodatak modula, pa kompletan vodič (prvi fajl u preuzimanjima).
  const moduleFiles =
    step.kind === "module"
      ? [...new Set([step.module.attachmentId, m.downloads[0]?.id].filter((x): x is string => Boolean(x)))]
          .map((id) => m.downloads.find((d) => d.id === id))
          .filter((d): d is (typeof m.downloads)[number] => Boolean(d))
      : [];
  const info =
    step.kind === "day" ? (
      <DayInfo day={step.day} places={dayPlaces} tipsMd={dayTips(days[step.day.dayNumber])} />
    ) : step.kind === "module" ? (
      moduleDay ? <DayInfo day={moduleDay} places={dayPlaces} /> : <ModuleInfo module={step.module} files={moduleFiles} />
    ) : step.kind === "downloads" ? (
      <DownloadsInfo files={m.downloads} />
    ) : step.kind === "prep" ? (
      <PrepInfo m={m} />
    ) : (
      <RouteInfo steps={steps} />
    );
  const markLabel = isDone
    ? [sr.materials.marked, sr.materials.markedShort]
    : step.kind === "day"
      ? [sr.materials.markDay, sr.materials.markDayShort]
      : step.kind === "prep"
        ? [sr.materials.markPrep, sr.materials.markPrepShort]
        : step.kind === "module"
          ? [sr.materials.markModule, sr.materials.markModuleShort]
          : step.kind === "downloads"
            ? [sr.materials.markDownloads, sr.materials.markDownloadsShort]
            : [sr.materials.markRoute, sr.materials.markRouteShort];
  const isModules = step.kind === "module" || step.kind === "downloads";
  const prevLabel = isModules ? sr.materials.prev : prev ? stepName(prev) : "";
  const nextLabel = !next ? "" : isModules ? (next.kind === "downloads" ? stepName(next) : sr.materials.nextModule) : stepName(next);

  const heading = (
    <div>
      <p className="text-t5 font-semibold text-ink-2 tabular-nums">{label}</p>
      <h1 ref={headingRef} tabIndex={-1} className="mt-2 text-t2 font-semibold text-balance outline-none md:text-d2">
        {title}
      </h1>
      {step.kind === "day" && (
        <p className="mt-2 text-t4 text-ink-2">
          {step.day.routeFrom} → {step.day.routeTo}
        </p>
      )}
      {m.isExample && <p className="mt-3 text-t5 text-ink-2">{sr.materials.exampleNote}</p>}
    </div>
  );
  const markTone = isDone ? toneFill : toneAccent;

  return (
    <main className="min-h-dvh bg-bg pb-[calc(var(--safe-bottom)+96px)] lg:pb-24">
      {header}

      <div className="mx-auto grid max-w-[1440px] gap-6 px-4 pt-6 md:grid-cols-[minmax(0,1fr)_280px] md:px-6 lg:grid-cols-[264px_minmax(0,1fr)_320px] lg:gap-12 lg:pt-8">
        {/* Leva kolona: koraci (desktop). */}
        <nav aria-label={sr.materials.stepsLabel} className="hidden lg:block">
          <div className="sticky top-[calc(var(--safe-top)+104px)] max-h-[calc(100dvh-var(--safe-top)-128px)] overflow-y-auto overscroll-contain pb-4">
            <p className="px-3 text-t5 font-semibold text-ink-2">{sr.materials.stepsLabel}</p>
            <div className="mt-2">
              <StepsList steps={steps} currentId={step.id} done={done} comingSoon={comingSoon} downloadsCount={m.downloads.length} />
            </div>
            <p className="mt-4 px-3 text-t5 text-ink-2">{sr.materials.savedHere}</p>
          </div>
        </nav>

        {/* Srednja kolona: korak. */}
        <article className="min-w-0">
          <button
            type="button"
            onClick={() => setSheet(true)}
            aria-haspopup="dialog"
            className="flex h-14 w-full items-center gap-3 rounded-[var(--radius-control)] bg-fill px-5 text-left transition-colors hover:bg-fill-2 lg:hidden"
          >
            <ListIcon className="size-6 shrink-0" />
            <span className="flex-1 text-t4 font-semibold">{sr.materials.stepsAll(steps.length)}</span>
            <ChevronRightIcon className="size-5 shrink-0 text-ink-2" />
          </button>

          {resumed && (
            <div role="status" className="mt-6 flex items-center gap-4 border-y border-hairline py-3 lg:mt-0 lg:mb-8">
              <p className="min-w-0 flex-1 text-t4">{sr.materials.resume(resumed)}</p>
              <button
                type="button"
                onClick={() => setResumed(null)}
                className="h-12 shrink-0 rounded-[var(--radius-control)] bg-fill px-5 text-t4 font-semibold transition-colors hover:bg-fill-2"
              >
                {sr.materials.resumeOk}
              </button>
            </div>
          )}

          {step.kind !== "module" && <div className="mt-8 lg:mt-0">{heading}</div>}

          <div className={step.kind === "module" ? "mt-6 lg:mt-0" : "mt-8"}>
            {step.kind === "module" && (
              <ModuleBody
                m={m}
                trip={trip}
                index={index}
                state={mods[step.module.id] ?? { status: "loading" }}
                files={moduleFiles}
                heading={heading}
                info={info}
                left={left}
                onLeft={setLeft}
                onRetry={retry}
                onLocked={onLocked}
                moduleStep={step}
              />
            )}
            {step.kind === "downloads" && (
              <DownloadsBody m={m} info={info} left={left} onLeft={setLeft} onLocked={onLocked} />
            )}
            {step.kind === "day" && (
              <DayBody
                m={m}
                trip={trip}
                dayNumber={step.day.dayNumber}
                state={days[step.day.dayNumber] ?? { status: "loading" }}
                places={dayPlaces}
                info={info}
                onRetry={retry}
                onLocked={onLocked}
              />
            )}
            {step.kind === "prep" && <PrepBody m={m} trip={trip} info={info} onLocked={onLocked} />}
            {step.kind === "route" && <RouteBody m={m} info={info} />}
          </div>

          {/* Desktop: tri velika dugmeta na dnu. */}
          <nav aria-label={sr.materials.stepsLabel} className="mt-12 hidden grid-cols-[1fr_auto_1fr] items-center gap-4 border-t border-hairline pt-8 lg:grid">
            <div>
              {prev && (
                <Link href={prev.href} scroll={false} className={`${navBase} ${toneFill} h-12 gap-2 pr-6 pl-4 text-t4`}>
                  <ChevronLeftIcon className="size-5" />
                  {prevLabel}
                </Link>
              )}
            </div>
            <button type="button" onClick={mark} aria-pressed={isDone} title={isDone ? sr.materials.unmarkHint : undefined} className={`${navBase} ${markTone} h-14 gap-2 px-8 text-t4`}>
              <CheckIcon className="size-5" />
              {markLabel[0]}
            </button>
            <div className="text-right">
              {next && (
                <Link href={next.href} scroll={false} className={`${navBase} ${toneFill} h-12 gap-2 pr-4 pl-6 text-t4`}>
                  {nextLabel}
                  <ChevronRightIcon className="size-5" />
                </Link>
              )}
            </div>
          </nav>
        </article>

        {/* Desna kolona: „Šta danas radiš" (tablet i desktop). */}
        <aside className="hidden md:block">
          <StickyIfFits className="panel p-6">{info}</StickyIfFits>
        </aside>
      </div>

      {/* Telefon i tablet: lepljiva donja traka. */}
      <nav
        aria-label={sr.materials.stepsLabel}
        className="bar fixed inset-x-0 bottom-0 z-30 px-3 pt-3 pb-[calc(var(--safe-bottom)+12px)] lg:hidden border-t border-hairline"
      >
        <div className="mx-auto flex max-w-[720px] gap-2">
          {prev ? (
            <Link href={prev.href} scroll={false} className={barSide}>
              <ChevronLeftIcon className="size-[18px] shrink-0" />
              {sr.materials.prev}
            </Link>
          ) : null}
          <button type="button" onClick={mark} aria-pressed={isDone} className={`${navBase} ${markTone} h-12 min-w-0 flex-1 gap-1 px-3 text-t4`}>
            <CheckIcon className="size-5 shrink-0" />
            <span className="truncate">{markLabel[1]}</span>
          </button>
          {next ? (
            <Link href={next.href} scroll={false} className={barSide}>
              {sr.materials.next}
              <ChevronRightIcon className="size-[18px] shrink-0" />
            </Link>
          ) : null}
        </div>
      </nav>

      <StepsSheet open={sheet} onClose={closeSheet}>
        <StepsList
          steps={steps}
          currentId={step.id}
          done={done}
          onNavigate={closeSheet}
          comingSoon={comingSoon}
          downloadsCount={m.downloads.length}
        />
        <p className="mt-4 px-3 text-t5 text-ink-2">{sr.materials.savedHere}</p>
      </StepsSheet>
      {children}
    </main>
  );
}

/**
 * Lepljivo samo kad cela kolona staje u ekran; inače teče sa stranom (da kraj kolone nikad ne bude odsečen).
 */
function StickyIfFits({ className, children }: { className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setFits(el.offsetHeight + 128 <= window.innerHeight);
    const ro = new ResizeObserver(check);
    ro.observe(el);
    window.addEventListener("resize", check);
    check();
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", check);
    };
  }, []);
  return (
    <div ref={ref} className={`${className} ${fits ? "sticky top-[calc(var(--safe-top)+104px)]" : ""}`}>
      {children}
    </div>
  );
}

/** Na telefonu se „Šta danas radiš" prikazuje u toku sadržaja (posle videa); od tableta je u desnoj koloni. */
function InlineInfo({ children }: { children: React.ReactNode }) {
  return <div className="mt-10 border-t border-hairline pt-8 md:hidden">{children}</div>;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-t3 font-semibold md:text-d3">{children}</h2>;
}

function DayBody({
  m,
  trip,
  dayNumber,
  state,
  places,
  info,
  onRetry,
  onLocked,
}: {
  m: TripMaterialsOverview;
  trip: MaterialsTrip;
  dayNumber: number;
  state: DayState;
  places: TripMaterialsOverview["places"];
  info: React.ReactNode;
  onRetry: () => void;
  onLocked: (l: LockedError) => void;
}) {
  const videos = m.videos.filter((v) => v.dayNumber === dayNumber);
  const photo = state.status === "ready" ? state.content.photoUrl : null;
  const fallbackPhoto = trip.gallery.length ? trip.gallery[(dayNumber - 1) % trip.gallery.length] : trip.coverImage;

  // Video dana; bez videa fotografija dana, pa mapa dana. Nikad prazno.
  let media: React.ReactNode;
  if (videos.length) {
    media = (
      <StepVideo
        key={dayNumber}
        slug={m.slug}
        videos={videos}
        poster={photo ?? fallbackPhoto}
        isExample={m.isExample}
        watermark={m.watermark}
        onLocked={onLocked}
      />
    );
  } else if (state.status === "loading") {
    media = <div aria-hidden className="aspect-video rounded-[var(--radius-panel)] bg-fill" />;
  } else if (photo) {
    media = (
      <div className="relative aspect-video overflow-hidden rounded-[var(--radius-panel)] bg-fill">
        <Image src={photo} alt="" fill unoptimized sizes="(max-width: 1023px) 100vw, 720px" className="object-cover" />
      </div>
    );
  } else if (places.length) {
    media = (
      <div className="aspect-video overflow-hidden rounded-[var(--radius-panel)]">
        <RouteMap places={places} bounds={null} width={960} height={540} label={sr.materials.dayMap(dayNumber)} />
      </div>
    );
  } else {
    media = (
      <div className="relative aspect-video overflow-hidden rounded-[var(--radius-panel)] bg-fill">
        <Image src={fallbackPhoto} alt="" fill sizes="(max-width: 1023px) 100vw, 720px" className="object-cover" />
      </div>
    );
  }

  return (
    <>
      {media}
      <InlineInfo>{info}</InlineInfo>
      <div className="mt-8">
        {state.status === "ready" ? (
          <>
            <Markdown source={state.content.day.descriptionMd} />
            {state.content.day.costNote && (
              <p className="mt-6 text-t5 text-ink-2">
                {sr.materials.dayCost}: {state.content.day.costNote}
              </p>
            )}
            <Watermark text={state.content.watermark} className="mt-8 border-t border-hairline pt-4" />
          </>
        ) : state.status === "error" ? (
          <div role="alert" className="border-y border-hairline py-6">
            <p className="text-t4">{sr.materials.dayError}</p>
            <button type="button" onClick={onRetry} className={`${btnSecondary} mt-4`}>
              {sr.materials.dayRetry}
            </button>
          </div>
        ) : (
          <div role="status" aria-label={sr.materials.dayLoading(dayNumber)} className="max-w-[640px] space-y-3">
            <div className="h-4 w-full rounded-[var(--radius-control)] bg-fill" />
            <div className="h-4 w-11/12 rounded-[var(--radius-control)] bg-fill" />
            <div className="h-4 w-4/5 rounded-[var(--radius-control)] bg-fill" />
            <div className="h-4 w-full rounded-[var(--radius-control)] bg-fill" />
            <div className="h-4 w-2/3 rounded-[var(--radius-control)] bg-fill" />
          </div>
        )}
      </div>
    </>
  );
}

function PrepBody({
  m,
  trip,
  info,
  onLocked,
}: {
  m: TripMaterialsOverview;
  trip: MaterialsTrip;
  info: React.ReactNode;
  onLocked: (l: LockedError) => void;
}) {
  const videos = m.videos.filter((v) => v.dayNumber === null);
  return (
    <>
      <p className="max-w-[640px] text-t4">{sr.materials.prepIntro}</p>
      {videos.length > 0 && (
        <div className="mt-8">
          <StepVideo
            slug={m.slug}
            videos={videos}
            poster={trip.coverImage}
            isExample={m.isExample}
            watermark={m.watermark}
            onLocked={onLocked}
          />
        </div>
      )}
      <InlineInfo>{info}</InlineInfo>

      {m.budget.length > 0 && (
        <section className="mt-12">
          <SectionTitle>{sr.materials.budgetTitle}</SectionTitle>
          <div className="mt-4">
            <BudgetTable materials={m} />
          </div>
        </section>
      )}
      {m.packing.length > 0 && (
        <section className="mt-12">
          <SectionTitle>{sr.materials.packingTitle}</SectionTitle>
          <div className="mt-4">
            <PackingList materials={m} />
          </div>
        </section>
      )}
      <Watermark text={m.watermark} className="mt-6" />
      {m.pdf.available && (
        <section className="mt-12 border-t border-hairline pt-8">
          <SectionTitle>{sr.materials.pdfTitle}</SectionTitle>
          <PdfDownload slug={m.slug} pdf={m.pdf} onLocked={onLocked} />
        </section>
      )}
    </>
  );
}

/**
 * Modul: video, odmah ispod linkovi i PDF-ovi (video na kraju kaže da su ispod), pa oznaka, naslov i opis.
 */
function ModuleBody({
  m,
  trip,
  index,
  state,
  files,
  heading,
  info,
  left,
  onLeft,
  onRetry,
  onLocked,
  moduleStep,
}: {
  m: TripMaterialsOverview;
  trip: MaterialsTrip;
  index: number;
  state: ModuleState;
  files: TripMaterialsOverview["downloads"];
  heading: React.ReactNode;
  info: React.ReactNode;
  left: Record<string, number>;
  onLeft: (id: string, n: number) => void;
  onRetry: () => void;
  onLocked: (l: LockedError) => void;
  moduleStep: { module: TripMaterialsOverview["modules"][number] };
}) {
  const mod = moduleStep.module;
  // Sličica modula (potpisana, sa servera), a bez nje naslovna slika ili galerija putovanja.
  const poster =
    mod.posterUrl || (index === 0 || trip.gallery.length === 0 ? trip.coverImage : trip.gallery[(index - 1) % trip.gallery.length]);
  return (
    <>
      <ModuleVideo slug={m.slug} module={mod} poster={poster} watermark={m.watermark} onLocked={onLocked} />
      <ModuleResources
        slug={m.slug}
        links={state.status === "ready" ? state.content.module.links : []}
        files={files}
        left={left}
        onLeft={onLeft}
        onLocked={onLocked}
      />
      <div className="mt-8">{heading}</div>
      <div className="mt-6">
        {state.status === "ready" ? (
          <>
            <Markdown source={state.content.module.descriptionMd} />
            <Watermark text={state.content.watermark} className="mt-8 border-t border-hairline pt-4" />
          </>
        ) : state.status === "error" ? (
          <div role="alert" className="border-y border-hairline py-6">
            <p className="text-t4">{sr.materials.moduleError}</p>
            <button type="button" onClick={onRetry} className={`${btnSecondary} mt-4`}>
              {sr.materials.dayRetry}
            </button>
          </div>
        ) : (
          <div role="status" aria-label={sr.materials.moduleLoading} className="max-w-[640px] space-y-3">
            <div className="h-4 w-full rounded-[var(--radius-control)] bg-fill" />
            <div className="h-4 w-4/5 rounded-[var(--radius-control)] bg-fill" />
          </div>
        )}
      </div>
      <InlineInfo>{info}</InlineInfo>
    </>
  );
}

/** „Preuzimanja": svi PDF-ovi sa brojem preostalih preuzimanja, pa „Uskoro". */
function DownloadsBody({
  m,
  info,
  left,
  onLeft,
  onLocked,
}: {
  m: TripMaterialsOverview;
  info: React.ReactNode;
  left: Record<string, number>;
  onLeft: (id: string, n: number) => void;
  onLocked: (l: LockedError) => void;
}) {
  return (
    <>
      <p className="max-w-[640px] text-t4">{sr.materials.downloadsIntro}</p>
      <div className="mt-6 border-y border-hairline">
        <DownloadList slug={m.slug} files={m.downloads} left={left} onLeft={onLeft} onLocked={onLocked} />
      </div>
      <p className="mt-3 text-t5 text-ink-2">{sr.materials.pdfRefundNote}</p>
      {m.comingSoonMd && (
        <section className="mt-12 border-t border-hairline pt-8">
          <SectionTitle>{sr.trip.comingSoonTitle}</SectionTitle>
          <div className="mt-4">
            <Markdown source={m.comingSoonMd} />
          </div>
        </section>
      )}
      <Watermark text={m.watermark} className="mt-8" />
      <InlineInfo>{info}</InlineInfo>
    </>
  );
}

function RouteBody({ m, info }: { m: TripMaterialsOverview; info: React.ReactNode }) {
  return (
    <>
      <p className="max-w-[640px] text-t4">{sr.materials.routeIntro}</p>
      <div className="mt-8">
        <MaterialsMap materials={m} />
      </div>
      <Watermark text={m.watermark} className="mt-6" />
      <InlineInfo>{info}</InlineInfo>
    </>
  );
}

/** Skeleton koraka (kratko, dok se ne odluči koji korak se otvara). */
export function StepSkeleton() {
  return (
    <div role="status" aria-label={sr.loading.page} className="mx-auto grid max-w-[1440px] gap-6 px-4 pt-6 md:grid-cols-[minmax(0,1fr)_280px] md:px-6 lg:grid-cols-[264px_minmax(0,1fr)_320px] lg:gap-12 lg:pt-8">
      <div className="hidden space-y-2 lg:block">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-14 rounded-[var(--radius-inner)] bg-fill" />
        ))}
      </div>
      <div>
        <div className="h-14 rounded-[var(--radius-control)] bg-fill lg:hidden" />
        <div className="mt-8 h-4 w-32 rounded-[var(--radius-control)] bg-fill lg:mt-0" />
        <div className="mt-3 h-10 w-3/4 rounded-[var(--radius-control)] bg-fill" />
        <div className="mt-8 aspect-video rounded-[var(--radius-panel)] bg-fill" />
      </div>
      <div className="panel hidden h-[480px] md:block" />
    </div>
  );
}

