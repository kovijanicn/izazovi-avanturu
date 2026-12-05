import type { TripDaySummary } from "@/types";

/**
 * Koraci blueprinta: „Pre puta", „Dan 1 … Dan N", „Cela ruta". Svaki korak ima svoj URL:
 * /moja-putovanja/[slug]/priprema, /dan/[n], /ruta. Napredak (pređeni koraci + poslednji otvoren)
 * čuva se u localStorage po korisniku i putovanju.
 */

export type StepId = "priprema" | "ruta" | `dan-${number}`;

export type Step =
  | { id: "priprema"; kind: "prep"; href: string }
  | { id: `dan-${number}`; kind: "day"; href: string; day: TripDaySummary }
  | { id: "ruta"; kind: "route"; href: string };

export const materialsBase = (slug: string) => `/moja-putovanja/${encodeURIComponent(slug)}`;

export function buildSteps(slug: string, days: TripDaySummary[], hasRoute: boolean): Step[] {
  const base = materialsBase(slug);
  const steps: Step[] = [{ id: "priprema", kind: "prep", href: `${base}/priprema` }];
  for (const day of days) steps.push({ id: `dan-${day.dayNumber}`, kind: "day", href: `${base}/dan/${day.dayNumber}`, day });
  if (hasRoute) steps.push({ id: "ruta", kind: "route", href: `${base}/ruta` });
  return steps;
}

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

export type Progress = { done: StepId[]; last: StepId | null };

const EMPTY: Progress = { done: [], last: null };

export const progressKey = (userId: string, slug: string) => `ia_progress_${userId}_${slug}`;

function isStepId(v: unknown): v is StepId {
  return typeof v === "string" && /^(priprema|ruta|dan-\d+)$/.test(v);
}

/** Čita napredak; oštećen zapis → prazan. Stari zapis (`ia_day_<slug>`, indeks dana) postaje poslednji korak. */
export function parseProgress(raw: string | null, legacyDayIndex: string | null = null): Progress {
  if (raw) {
    try {
      const v = JSON.parse(raw) as { done?: unknown; last?: unknown };
      const done = Array.isArray(v.done) ? [...new Set(v.done.filter(isStepId))] : [];
      return { done, last: isStepId(v.last) ? v.last : null };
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
  return { ...progress, done: [...set] };
}
