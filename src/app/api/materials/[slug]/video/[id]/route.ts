import { NextResponse, type NextRequest } from "next/server";
import type { VideoEmbed } from "@/types";
import { watermarkText } from "@/lib/db/materials";
import { protectionConfig } from "@/lib/protection/config";
import { jsonError, openMaterials, PRIVATE } from "@/lib/protection/materials-route";
import { buildVideoEmbed, VideoConfigError } from "@/lib/video";

export const dynamic = "force-dynamic";

/** Link za plejer: Bunny potpisan (ističe), Vimeo privatni hash, YouTube običan. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const opened = await openMaterials(req, slug, "video");
  if ("response" in opened) return opened.response;

  // Video lekcija (stara putovanja) ili video modula (id modula, npr. „02_vozilo").
  const lesson = opened.loaded.parts.videos.find((v) => v.id === id);
  const mod = lesson ? null : opened.loaded.parts.modules.find((m) => m.id === id);
  if (!lesson && !mod?.video) return jsonError("not_found", 404);
  // Modul bez video id-ja: „Video stiže uskoro" (klijent ga ne traži; ovo nije greška sadržaja).
  if (mod?.video && !mod.video.videoId) return jsonError("video_coming_soon", 409);
  const video = lesson ?? { provider: mod!.video!.provider, videoId: mod!.video!.videoId! };
  const start = Number(req.nextUrl.searchParams.get("start") ?? 0);
  try {
    const embed = buildVideoEmbed(video, {
      startSec: Number.isFinite(start) ? Math.min(start, 24 * 3600) : 0,
      ttlSec: protectionConfig().videoTtlSec,
    });
    const body: VideoEmbed = { ...embed, watermark: watermarkText(opened.user.email) };
    return NextResponse.json(body, { headers: PRIVATE });
  } catch (err) {
    if (err instanceof VideoConfigError) {
      console.error("video config:", err.message);
      return jsonError("video_unavailable", 503);
    }
    throw err;
  }
}
