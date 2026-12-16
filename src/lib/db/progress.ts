import { z } from "zod";
import type { MaterialsProgress, MaterialsStepId } from "@/types";
import { hasSupabase } from "@/lib/env";
import { createAdminClient, createClient } from "@/lib/supabase/server";

/**
 * Napredak kupca kroz korake materijala (`GET/PUT /api/materials/[slug]/progress`).
 * - Supabase: tabela `material_progress` (0008), service role posle provere pristupa;
 *   bez service role sesija korisnika + RLS (samo svoj red, samo uz aktivan pristup).
 * - Demo: memorija servera (po instanci, kao ostala demo skladišta zaštite).
 */

export const STEP_ID_RE = /^(priprema|ruta|preuzimanja|dan-[1-9]\d?|modul-[a-z0-9_]{1,40})$/;
/** Najveće telo PUT zahteva (bajtova). */
export const MAX_PROGRESS_BODY = 4096;
const MAX_STEPS = 64;

export const EMPTY_PROGRESS: MaterialsProgress = { completed: [], lastStep: null, updatedAt: null };

const stepId = z.string().max(46).regex(STEP_ID_RE) as unknown as z.ZodType<MaterialsStepId>;

export const progressBodySchema = z
  .object({
    completed: z.array(stepId).max(MAX_STEPS),
    lastStep: stepId.nullable(),
  })
  .strict();

export type ProgressInput = z.infer<typeof progressBodySchema>;

/**
 * Id-jevi koraka koji postoje za dato putovanje: „Pre puta", dani 1..N i „Cela ruta" (kad ima tačaka).
 * Putovanje sa modulima: samo `modul-<id>` i „Preuzimanja" (kad ima fajlova).
 */
export function knownSteps(
  dayNumbers: number[],
  hasRoute: boolean,
  modules: { moduleIds: string[]; hasDownloads: boolean } | null = null,
): Set<MaterialsStepId> {
  if (modules && modules.moduleIds.length > 0) {
    const ids = new Set<MaterialsStepId>(modules.moduleIds.map((id) => `modul-${id}` as const));
    if (modules.hasDownloads) ids.add("preuzimanja");
    return ids;
  }
  const ids = new Set<MaterialsStepId>(["priprema"]);
  for (const n of dayNumbers) ids.add(`dan-${n}`);
  if (hasRoute) ids.add("ruta");
  return ids;
}

/**
 * Proverava telo naspram koraka putovanja. Nepoznat korak → greška (klijent šalje samo postojeće).
 * Duplikati se uklanjaju, redosled se čuva.
 */
export function validateProgress(
  body: unknown,
  known: Set<MaterialsStepId>,
): { ok: true; value: ProgressInput } | { ok: false } {
  const parsed = progressBodySchema.safeParse(body);
  if (!parsed.success) return { ok: false };
  const { completed, lastStep } = parsed.data;
  if (completed.some((id) => !known.has(id))) return { ok: false };
  if (lastStep !== null && !known.has(lastStep)) return { ok: false };
  return { ok: true, value: { completed: [...new Set(completed)], lastStep } };
}

// ───────────────────────── skladište ─────────────────────────

const g = globalThis as typeof globalThis & { __iaProgress?: Map<string, MaterialsProgress> };
const memory = () => (g.__iaProgress ??= new Map());
const MEMORY_MAX = 50_000;
const memKey = (userId: string, tripId: string) => `${userId}:${tripId}`;

/* eslint-disable @typescript-eslint/no-explicit-any */
const rowToProgress = (r: any): MaterialsProgress => ({
  completed: (r.completed ?? []).filter((id: string) => STEP_ID_RE.test(id)),
  lastStep: r.last_step && STEP_ID_RE.test(r.last_step) ? r.last_step : null,
  updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

async function db() {
  return createAdminClient() ?? (await createClient());
}

export async function getProgress(userId: string, tripId: string): Promise<MaterialsProgress> {
  if (!hasSupabase) return memory().get(memKey(userId, tripId)) ?? EMPTY_PROGRESS;
  const client = await db();
  if (!client) return EMPTY_PROGRESS;
  const { data, error } = await client
    .from("material_progress")
    .select("completed, last_step, updated_at")
    .eq("user_id", userId)
    .eq("trip_id", tripId)
    .maybeSingle();
  if (error) throw new Error(`progress read: ${error.message}`);
  return data ? rowToProgress(data) : EMPTY_PROGRESS;
}

export async function saveProgress(
  userId: string,
  tripId: string,
  input: ProgressInput,
  now = new Date(),
): Promise<MaterialsProgress> {
  const value: MaterialsProgress = { completed: input.completed, lastStep: input.lastStep, updatedAt: now.toISOString() };
  if (!hasSupabase) {
    const map = memory();
    if (map.size >= MEMORY_MAX && !map.has(memKey(userId, tripId))) map.clear();
    map.set(memKey(userId, tripId), value);
    return value;
  }
  const client = await db();
  if (!client) throw new Error("progress write: no database client");
  const { data, error } = await client
    .from("material_progress")
    .upsert(
      { user_id: userId, trip_id: tripId, completed: value.completed, last_step: value.lastStep, updated_at: value.updatedAt },
      { onConflict: "user_id,trip_id" },
    )
    .select("completed, last_step, updated_at")
    .single();
  if (error) throw new Error(`progress write: ${error.message}`);
  return rowToProgress(data);
}

/** Samo testovi. */
export const resetProgressStore = () => memory().clear();
