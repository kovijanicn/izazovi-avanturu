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

  const video = opened.loaded.parts.videos.find((v) => v.id === id);
  if (!video) return jsonError("not_found", 404);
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
