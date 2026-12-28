import type { MaterialsProgress, TripDaySummary, TripModuleSummary } from "@/types";

/**
 * Koraci blueprinta: „Pre puta", „Dan 1 … Dan N", „Cela ruta". Svaki korak ima svoj URL:
 * /moja-putovanja/[slug]/priprema, /dan/[n], /ruta.
 * Putovanje sa modulima: moduli redom (/modul/[id]) pa „Preuzimanja" (/preuzimanja). Napredak (pređeni koraci + poslednji otvoren)
 * čuva se na serveru (`/api/materials/[slug]/progress`) i u localStorage po korisniku i putovanju (rezerva).
 */

export type StepId = "priprema" | "ruta" | "preuzimanja" | `dan-${number}` | `modul-${string}`;

export type Step =
  | { id: "priprema"; kind: "prep"; href: string }
  | { id: `dan-${number}`; kind: "day"; href: string; day: TripDaySummary }
  | { id: "ruta"; kind: "route"; href: string }
  | { id: `modul-${string}`; kind: "module"; href: string; module: TripModuleSummary }
  | { id: "preuzimanja"; kind: "downloads"; href: string };

export const materialsBase = (slug: string) => `/moja-putovanja/${encodeURIComponent(slug)}`;

export function buildSteps(
  slug: string,
  days: TripDaySummary[],
  hasRoute: boolean,
  modules: TripModuleSummary[] = [],
  hasDownloads = false,
): Step[] {
  const base = materialsBase(slug);
  if (modules.length > 0) {
    const steps: Step[] = [...modules]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((module) => ({ id: `modul-${module.id}` as const, kind: "module" as const, href: `${base}/modul/${encodeURIComponent(module.id)}`, module }));
    if (hasDownloads) steps.push({ id: "preuzimanja", kind: "downloads", href: `${base}/preuzimanja` });
    return steps;
  }
  const steps: Step[] = [{ id: "priprema", kind: "prep", href: `${base}/priprema` }];
  for (const day of days) steps.push({ id: `dan-${day.dayNumber}`, kind: "day", href: `${base}/dan/${day.dayNumber}`, day });
  if (hasRoute) steps.push({ id: "ruta", kind: "route", href: `${base}/ruta` });
  return steps;
}

/** Celina na mapi vodiča: priprema pre polaska i sam put. */
export type Stage = { id: "home" | "road"; steps: Step[] };

/** Koraci podeljeni na „Kod kuće" i „Na putu". „Preuzimanja" nisu stanica, stoje ispod mape. */
export function buildStages(steps: Step[]): Stage[] {
  const isHome = (s: Step) => s.kind === "prep" || (s.kind === "module" && s.module.group === "prep");
  const stages: Stage[] = [
    { id: "home", steps: steps.filter(isHome) },
    { id: "road", steps: steps.filter((s) => !isHome(s) && s.kind !== "downloads") },
  ];
  return stages.filter((s) => s.steps.length > 0);
}

/** Prvi korak koji još nije pređen; `null` kad je sve pređeno. */
export const nextStep = (steps: Step[], done: ReadonlySet<StepId>): Step | null => steps.find((s) => !done.has(s.id)) ?? null;

/**
 * Korak iz putanje. `null` = koren (`/moja-putovanja/[slug]`), `"unknown"` = putanja ne postoji
 * (npr. dan 12 kad putovanje ima 8 dana).
 */
export function stepFromPath(pathname: string, slug: string, steps: Step[]): Step | null | "unknown" {
  const base = materialsBase(slug);
  const rest = pathname.startsWith(base) ? pathname.slice(base.length).replace(/\/+$/, "") : null;
  if (rest === null) return "unknown";
  if (rest === "") return null;
  return steps.find((s) => s.href === `${base}${rest}`) ?? "unknown";
}

/** `at`: ISO vreme poslednje izmene (za spajanje sa serverom; stari zapisi ga nemaju). */
export type Progress = { done: StepId[]; last: StepId | null; at?: string };

const EMPTY: Progress = { done: [], last: null };

export const progressKey = (userId: string, slug: string) => `ia_progress_${userId}_${slug}`;

function isStepId(v: unknown): v is StepId {
  return typeof v === "string" && /^(priprema|ruta|preuzimanja|dan-\d+|modul-[a-z0-9_]{1,40})$/.test(v);
}

/** Čita napredak; oštećen zapis → prazan. Stari zapis (`ia_day_<slug>`, indeks dana) postaje poslednji korak. */
export function parseProgress(raw: string | null, legacyDayIndex: string | null = null): Progress {
  if (raw) {
    try {
      const v = JSON.parse(raw) as { done?: unknown; last?: unknown; at?: unknown };
      const done = Array.isArray(v.done) ? [...new Set(v.done.filter(isStepId))] : [];
      const at = typeof v.at === "string" && !Number.isNaN(Date.parse(v.at)) ? v.at : undefined;
      return at ? { done, last: isStepId(v.last) ? v.last : null, at } : { done, last: isStepId(v.last) ? v.last : null };
    } catch {
      return EMPTY;
    }
  }
  const idx = Number(legacyDayIndex);
  if (legacyDayIndex !== null && Number.isInteger(idx) && idx >= 0) return { done: [], last: `dan-${idx + 1}` };
  return EMPTY;
}

/** Koliko pređenih koraka postoji u trenutnom spisku (stari id-jevi se ne broje). */
export function countDone(progress: Progress, steps: Step[]): number {
  const ids = new Set(steps.map((s) => s.id));
  return progress.done.filter((id) => ids.has(id)).length;
}

export function toggleDone(progress: Progress, id: StepId, done: boolean): Progress {
  const set = new Set(progress.done);
  if (done) set.add(id);
  else set.delete(id);
  return { ...progress, done: [...set], at: new Date().toISOString() };
}

/** Poslednji otvoren korak, sa vremenom izmene. */
export const withLast = (progress: Progress, last: StepId): Progress => ({ ...progress, last, at: new Date().toISOString() });

const time = (iso: string | null | undefined) => (iso ? Date.parse(iso) || 0 : 0);

/**
 * Spaja lokalni napredak sa serverskim: pređeni koraci su unija, a poslednji korak je iz novijeg zapisa
 * (lokalni bez vremena je stariji od serverskog). Nepoznati id-jevi sa servera se odbacuju.
 */
export function mergeProgress(local: Progress, server: MaterialsProgress): Progress {
  const done = [...new Set([...local.done, ...server.completed.filter(isStepId)])];
  const serverLast = isStepId(server.lastStep) ? server.lastStep : null;
  const serverNewer = time(server.updatedAt) >= time(local.at) && server.updatedAt !== null;
  const last = (serverNewer ? serverLast ?? local.last : local.last ?? serverLast) ?? null;
  const atMs = Math.max(time(local.at), time(server.updatedAt));
  return atMs ? { done, last, at: new Date(atMs).toISOString() } : { done, last };
}

/** Telo za `PUT .../progress`: samo koraci koji postoje u ovom putovanju. */
export function progressPayload(progress: Progress, steps: Step[]): { completed: StepId[]; lastStep: StepId | null } {
  const ids = new Set<string>(steps.map((s) => s.id));
  return {
    completed: progress.done.filter((id) => ids.has(id)),
    lastStep: progress.last && ids.has(progress.last) ? progress.last : null,
  };
}

/** Kratak naziv dela koji stiže („Dani 3–8") iz teksta „Uskoro": deo pre zagrade ili dvotačke. */
export function comingSoonLabel(md: string | null): string | null {
  if (!md) return null;
  const head = md.split(/[(:\n]/)[0].replace(/[*_#]/g, "").trim();
  return head && head.length <= 40 ? head : null;
}
