import { NextResponse, type NextRequest } from "next/server";
import { buildDayContent } from "@/lib/db/materials";
import { getTripBySlug } from "@/lib/db/trips";
import { jsonError, openMaterials, PRIVATE } from "@/lib/protection/materials-route";
import { protectionStore } from "@/lib/protection/store";

export const dynamic = "force-dynamic";

/** Jedan dan materijala, sa nevidljivim otiskom kupca. Beleži otvoren dan (pravilo za povraćaj). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string; n: string }> }) {
  const { slug, n } = await params;
  const dayNumber = /^\d{1,3}$/.test(n) ? Number(n) : NaN;
  if (!Number.isInteger(dayNumber) || dayNumber < 1) return jsonError("not_found", 404);

  const opened = await openMaterials(req, slug, "day", { dayNumber });
  if ("response" in opened) return opened.response;
  const { loaded, user } = opened;

  const trip = await getTripBySlug(slug);
  const gallery = trip?.gallery.length ? trip.gallery : trip ? [trip.coverImage] : [];
  const photo = gallery.length ? gallery[(dayNumber - 1) % gallery.length] : null;
  const content = await buildDayContent(loaded, user, dayNumber, photo);
  if (!content) return jsonError("not_found", 404);

  if (loaded.purchase) {
    await protectionStore()
      .markDayOpened(loaded.purchase.id, dayNumber)
      .catch((err: Error) => console.error("day opened failed:", err.message));
  }
  return NextResponse.json(content, { headers: PRIVATE });
}
