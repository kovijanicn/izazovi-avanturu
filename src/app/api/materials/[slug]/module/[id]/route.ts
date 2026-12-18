import { NextResponse, type NextRequest } from "next/server";
import { buildModuleContent } from "@/lib/db/materials";
import { jsonError, openMaterials, PRIVATE } from "@/lib/protection/materials-route";
import { protectionStore } from "@/lib/protection/store";

export const dynamic = "force-dynamic";

const MODULE_ID_RE = /^[a-z0-9_]{1,64}$/;

/**
 * Jedan modul (poglavlje ili dan) sa nevidljivim otiskom kupca. Isti čuvar kao `/day/[n]`;
 * modul vezan za dan beleži se kao otvoren dan (pravilo za povraćaj).
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  if (!MODULE_ID_RE.test(id)) return jsonError("not_found", 404);

  const opened = await openMaterials(req, slug, "day");
  if ("response" in opened) return opened.response;
  const { loaded, user } = opened;

  const content = await buildModuleContent(loaded, user, id);
  if (!content) return jsonError("not_found", 404);

  const dayNumber = content.module.dayNumber;
  if (loaded.purchase && dayNumber !== null) {
    await protectionStore()
      .markDayOpened(loaded.purchase.id, dayNumber)
      .catch((err: Error) => console.error("day opened failed:", err.message));
  }
  return NextResponse.json(content, { headers: PRIVATE });
}
