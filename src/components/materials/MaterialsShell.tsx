"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { LockedError, MaterialsProgress, TripDayContent, TripMaterialsOverview, TripModuleContent } from "@/types";
import { sr } from "@/i18n/sr";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { CheckIcon, ChevronLeftIcon } from "@/components/ui/icons";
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
import { DayInfo } from "./StepInfo";
import { GuideMap } from "./GuideMap";
import { DownloadList, ModuleResources, ModuleVideo } from "./ModuleParts";
import { materialsFetch } from "./api";
import {
  buildStages,
  buildSteps,
  comingSoonLabel,
  materialsBase,
  mergeProgress,
  parseProgress,
  progressKey,
  progressPayload,
  stepFromPath,
  toggleDone,
  withLast,
  type Progress,
  type StepId,
} from "./steps";

/** Koliko se čeka napredak sa servera (do tada važi onaj iz localStorage-a). */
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

const iconCircle =
  "grid size-12 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-fill";

/**
 * Platforma materijala. Koren je mapa vodiča (`GuideMap`), a svaki korak ima svoj URL i na ekranu je sam:
 * jedan naslov, jedan video, ono što uz njega treba i jedno dugme „Gotovo" koje vraća na mapu.
 * Tekst dana i modula stiže tek kad se korak otvori (keš u memoriji). 423 sa bilo kog poziva prebacuje
 * na ekran za otključavanje.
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

function Header({ title, map, part }: { title: string; map?: string; part?: { label: string; index: number; total: number } }) {
  return (
    <header className="glass-solid sticky top-0 z-30 pt-[var(--safe-top)]">
      <div className="mx-auto grid h-16 max-w-[1080px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 md:h-[72px] lg:px-7">
        <Link
          href={map ?? "/account"}
          scroll={!map}
          className="inline-flex h-12 items-center gap-1 justify-self-start rounded-full pr-4 pl-2 text-t4 font-semibold text-ink transition-colors hover:bg-fill"
        >
          <ChevronLeftIcon className="size-5" />
          {map ? sr.materials.backToMap : <span className="max-md:sr-only">{sr.materials.back}</span>}
        </Link>
        {part ? (
          <div className="text-center">
            <p className="text-t5 font-semibold tabular-nums">{part.label}</p>
            <div aria-hidden className="mt-1.5 flex justify-center gap-1">
              {Array.from({ length: part.total }, (_, i) => (
                <span key={i} className={`h-1 w-4 rounded-full ${i <= part.index ? "bg-accent" : "bg-fill-2"}`} />
              ))}
            </div>
          </div>
        ) : (
          <p className="truncate text-t4 font-semibold">{title}</p>
        )}
        <ThemeToggle className={`${iconCircle} justify-self-end`} />
      </div>
    </header>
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
  const stages = useMemo(() => buildStages(steps), [steps]);
  const base = materialsBase(m.slug);

  // Napredak: odmah iz localStorage-a (posle hidratacije), pa spojen sa serverom (unija pređenih,
  // noviji poslednji korak). Upis ide u localStorage odmah, a na server sa odlaganjem; greške servera su tihe.
  const key = progressKey(userId, m.slug);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [synced, setSynced] = useState(false);
  /** Korak koji je upravo završen: mapa odatle produžava put. */
  const [arrivedFrom, setArrivedFrom] = useState<StepId | null>(null);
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

  // Nepostojeći korak → mapa.
  useEffect(() => {
    if (found === "unknown") router.replace(base, { scroll: false });
  }, [found, router, base]);

  // Pamti poslednji otvoren korak.
  const stepId = step?.id ?? null;
  useEffect(() => {
    if (!progress || !stepId || progress.last === stepId) return;
    save(withLast(progress, stepId));
  }, [stepId, progress, save]);

  // Promena ekrana: na vrh strane i fokus na naslov (ne pri prvom učitavanju). Mapu posle „Gotovo" pomera sama mapa.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shown = useRef<string | null>(null);
  const view = stepId ?? "mapa";
  useEffect(() => {
    const before = shown.current;
    shown.current = view;
    if (before === null || before === view) return;
    if (stepId) setArrivedFrom(null);
    if (stepId || !arrivedFrom) window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- samo na promenu ekrana
  }, [view]);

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
  const isDone = step ? done.has(step.id) : false;

  const finish = () => {
    if (!step || !progress) return;
    if (!isDone) {
      save(toggleDone(progress, step.id, true));
      if (step.kind !== "downloads") setArrivedFrom(step.id);
    }
    router.push(base, { scroll: false });
  };
  const unmark = () => {
    if (!step || !progress) return;
    save(toggleDone(progress, step.id, false));
    toast.show({ title: sr.materials.unmarked });
  };

  if (!step) {
    return (
      <main className="guide-page min-h-dvh bg-bg">
        <Header title={trip.title} />
        <GuideMap
          m={m}
          trip={trip}
          stages={stages}
          done={done}
          ready={progress !== null}
          arrivedFrom={arrivedFrom}
          comingSoon={comingSoon}
          downloadsHref={steps.find((s) => s.kind === "downloads")?.href ?? null}
        />
        {children}
      </main>
    );
  }

  const stage = stages.find((s) => s.steps.includes(step));
  const stageIndex = stage ? stage.steps.indexOf(step) : 0;
  const title =
    step.kind === "day"
      ? `${sr.materials.stepDay(step.day.dayNumber)}: ${step.day.title}`
      : step.kind === "prep"
        ? sr.materials.stepPrepTitle
        : step.kind === "module"
          ? step.module.dayNumber !== null
            ? `${step.module.label}: ${step.module.title}`
            : step.module.title
          : step.kind === "downloads"
            ? sr.materials.stepDownloadsTitle
            : sr.materials.stepRouteTitle;
  const stepDayNumber = step.kind === "day" ? step.day.dayNumber : step.kind === "module" ? step.module.dayNumber : null;
  const dayPlaces = stepDayNumber !== null ? m.places.filter((p) => p.dayNumber === stepDayNumber) : [];
  const moduleDay = step.kind === "module" && stepDayNumber !== null ? m.days.find((d) => d.dayNumber === stepDayNumber) : undefined;
  // Uz korak stoji samo njegov PDF; svi ostali su u „Preuzimanjima" ispod mape.
  const attachment = step.kind === "module" ? m.downloads.find((d) => d.id === step.module.attachmentId) : undefined;
  const infoDay = step.kind === "day" ? step.day : moduleDay;
  const info = infoDay && (
    <div className="panel mt-8 p-6">
      <DayInfo day={infoDay} places={dayPlaces} tipsMd={step.kind === "day" ? dayTips(days[step.day.dayNumber]) : null} />
    </div>
  );

  const heading = (
    <div>
      <h1 ref={headingRef} tabIndex={-1} className="text-t2 font-semibold text-balance outline-none md:text-d2">
        {title}
      </h1>
      {m.isExample && <p className="mt-3 text-t5 text-ink-2">{sr.materials.exampleNote}</p>}
    </div>
  );

  return (
    <main className="guide-page min-h-dvh bg-bg pb-[calc(var(--safe-bottom)+112px)]">
      <Header title={trip.title} map={base} part={stage && { label: stage.id === "home" ? sr.materials.part(sr.materials.stage.home, stageIndex + 1, stage.steps.length) : sr.materials.stage.road, index: stageIndex, total: stage.steps.length }} />

      <article className="mx-auto max-w-[760px] px-5 pt-6 lg:pt-10">
        {heading}
        {step.kind === "module" && (
          <ModuleBody
            m={m}
            trip={trip}
            index={steps.indexOf(step)}
            state={mods[step.module.id] ?? { status: "loading" }}
            files={attachment ? [attachment] : []}
            info={info}
            left={left}
            onLeft={setLeft}
            onRetry={retry}
            onLocked={onLocked}
            moduleStep={step}
          />
        )}
        {step.kind !== "module" && (
          <div className="mt-6">
            {step.kind === "downloads" && <DownloadsBody m={m} left={left} onLeft={setLeft} onLocked={onLocked} />}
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
            {step.kind === "prep" && <PrepBody m={m} trip={trip} onLocked={onLocked} />}
            {step.kind === "route" && <RouteBody m={m} />}
          </div>
        )}
        {isDone && step.kind !== "downloads" && (
          <button
            type="button"
            onClick={unmark}
            className="mx-auto mt-10 flex h-12 items-center gap-2 px-4 text-t5 text-ink-2 underline decoration-hairline underline-offset-4 hover:decoration-ink"
          >
            <CheckIcon className="size-[18px]" />
            {sr.materials.unmark}
          </button>
        )}
      </article>

      {/* Jedno dugme, uvek na istom mestu. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-bg px-5 pt-3 pb-[calc(var(--safe-bottom)+14px)]">
        <div className="mx-auto max-w-[480px]">
        <button type="button" onClick={finish} className={`${btnPrimary} h-14 w-full`}>
          {isDone || step.kind === "downloads" ? sr.materials.toMap : sr.materials.finishStep}
        </button>
        </div>
      </div>
      {children}
    </main>
  );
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
      {info}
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
            <div className="h-4 w-full rounded-full bg-fill" />
            <div className="h-4 w-11/12 rounded-full bg-fill" />
            <div className="h-4 w-4/5 rounded-full bg-fill" />
            <div className="h-4 w-full rounded-full bg-fill" />
            <div className="h-4 w-2/3 rounded-full bg-fill" />
          </div>
        )}
      </div>
    </>
  );
}

function PrepBody({
  m,
  trip,
  onLocked,
}: {
  m: TripMaterialsOverview;
  trip: MaterialsTrip;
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

/** Modul: jedna rečenica, video i odmah ispod ono što uz njega treba (linkovi i PDF; za dan i podaci dana). */
function ModuleBody({
  m,
  trip,
  index,
  state,
  files,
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
      <div className="mt-2">
        {state.status === "ready" ? (
          <Markdown source={state.content.module.descriptionMd} />
        ) : state.status === "error" ? (
          <div role="alert" className="border-y border-hairline py-6">
            <p className="text-t4">{sr.materials.moduleError}</p>
            <button type="button" onClick={onRetry} className={`${btnSecondary} mt-4`}>
              {sr.materials.dayRetry}
            </button>
          </div>
        ) : (
          <div role="status" aria-label={sr.materials.moduleLoading} className="py-1.5">
            <div className="h-4 w-4/5 rounded-full bg-fill" />
          </div>
        )}
      </div>
      <div className="mt-6">
        <ModuleVideo slug={m.slug} module={mod} poster={poster} watermark={m.watermark} onLocked={onLocked} />
      </div>
      <ModuleResources
        slug={m.slug}
        links={state.status === "ready" ? state.content.module.links : []}
        files={files}
        left={left}
        onLeft={onLeft}
        onLocked={onLocked}
      />
      {info}
      {state.status === "ready" && <Watermark text={state.content.watermark} className="mt-8" />}
    </>
  );
}

/** „Preuzimanja": svi PDF-ovi sa brojem preostalih preuzimanja, pa „Uskoro". */
function DownloadsBody({
  m,
  left,
  onLeft,
  onLocked,
}: {
  m: TripMaterialsOverview;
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
    </>
  );
}

function RouteBody({ m }: { m: TripMaterialsOverview }) {
  return (
    <>
      <p className="max-w-[640px] text-t4">{sr.materials.routeIntro}</p>
      <div className="mt-8">
        <MaterialsMap materials={m} />
      </div>
      <Watermark text={m.watermark} className="mt-6" />
    </>
  );
}

/** Skeleton mape, dok stiže vodič. */
export function MapSkeleton() {
  return (
    <div role="status" aria-label={sr.loading.page} className="mx-auto max-w-[1080px] px-5 pt-6 lg:px-10 lg:pt-12">
      <div className="h-9 w-3/4 max-w-[420px] rounded-full bg-fill" />
      <div className="mt-4 h-4 w-11/12 max-w-[480px] rounded-full bg-fill" />
      <div className="mt-28 space-y-11">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-4" style={{ paddingLeft: [8, 46, 68, 46, 8][i] }}>
            <div className="size-[76px] shrink-0 rounded-full bg-fill" />
            <div className="h-5 w-40 rounded-full bg-fill" />
          </div>
        ))}
      </div>
    </div>
  );
}
