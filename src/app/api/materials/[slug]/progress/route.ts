import { NextResponse, type NextRequest } from "next/server";
import { getProgress, knownSteps, MAX_PROGRESS_BODY, saveProgress, validateProgress } from "@/lib/db/progress";
import { jsonError, openProgress, PRIVATE } from "@/lib/protection/materials-route";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

/** Napredak kupca kroz korake (pređeni koraci + poslednji otvoren). */
export async function GET(_req: NextRequest, { params }: Ctx) {
  const { slug } = await params;
  const opened = await openProgress(slug);
  if ("response" in opened) return opened.response;
  try {
    return NextResponse.json(await getProgress(opened.user.id, opened.loaded.head.id), { headers: PRIVATE });
  } catch (err) {
    console.error("progress get failed:", (err as Error).message);
    return jsonError("server_error", 500);
  }
}

/** Zamenjuje napredak: `{ completed: StepId[], lastStep: StepId | null }`. Samo koraci koji postoje u putovanju. */
export async function PUT(req: NextRequest, { params }: Ctx) {
  const { slug } = await params;
  const opened = await openProgress(slug);
  if ("response" in opened) return opened.response;

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_PROGRESS_BODY) return jsonError("payload_too_large", 413);
  const raw = await req.text().catch(() => "");
  if (raw.length > MAX_PROGRESS_BODY) return jsonError("payload_too_large", 413);
  let body: unknown = null;
  try {
    body = JSON.parse(raw);
  } catch {
    return jsonError("invalid_body", 400);
  }

  const { head, parts } = opened.loaded;
  const known = knownSteps(
    parts.days.map((d) => d.dayNumber),
    parts.places.length > 0,
    { moduleIds: parts.modules.map((m) => m.id), hasDownloads: parts.downloads.length > 0 },
  );
  const checked = validateProgress(body, known);
  if (!checked.ok) return jsonError("invalid_body", 400);

  try {
    return NextResponse.json(await saveProgress(opened.user.id, head.id, checked.value), { headers: PRIVATE });
  } catch (err) {
    console.error("progress save failed:", (err as Error).message);
    return jsonError("server_error", 500);
  }
}
