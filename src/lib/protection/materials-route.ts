import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { loadMaterialsForUser, type AccessResult } from "@/lib/db/materials";
import { botGuard } from "./bot";
import { touchCurrentDevice } from "./devices";
import { guardMaterials, guardResponse } from "./guard";
import type { AccessKind } from "./store";

export const PRIVATE = { "Cache-Control": "private, no-store" };
export const SLUG_RE = /^[a-z0-9-]{1,100}$/;

export const jsonError = (error: string, status: number) => NextResponse.json({ error }, { status, headers: PRIVATE });

/**
 * Zajednički početak svih ruta materijala: BotID → prijava → pristup → čuvar (zaključavanje,
 * limiti, dnevnik, deljenje) → osvežavanje uređaja.
 */
export async function openMaterials(
  req: NextRequest,
  slug: string,
  kind: AccessKind,
  opts: { dayNumber?: number | null } = {},
): Promise<{ response: NextResponse } | { user: CurrentUser; loaded: Extract<AccessResult, { status: "ok" }> }> {
  const bot = await botGuard();
  if (bot) return { response: bot };
  const user = await getCurrentUser();
  if (!user) return { response: jsonError("unauthorized", 401) };
  if (!SLUG_RE.test(slug)) return { response: jsonError("not_found", 404) };

  const loaded = await loadMaterialsForUser(slug, user.id);
  if (loaded.status === "not_found") return { response: jsonError("not_found", 404) };
  if (loaded.status === "forbidden") return { response: jsonError("forbidden", 403) };

  const guard = await guardMaterials({
    user,
    headers: req.headers,
    kind,
    tripId: loaded.head.id,
    dayNumber: opts.dayNumber ?? null,
    origin: req.nextUrl.origin,
  });
  if (!guard.ok) return { response: guardResponse(guard) };
  await touchCurrentDevice(user, req.headers.get("user-agent"), req.nextUrl.origin);
  return { user, loaded };
}
