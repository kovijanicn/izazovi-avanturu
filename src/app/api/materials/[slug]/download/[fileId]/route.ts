import { NextResponse, type NextRequest } from "next/server";
import type { PdfDownloadLink } from "@/types";
import { createDownloadToken } from "@/lib/protection/downloads";
import { jsonError, openMaterials, PRIVATE } from "@/lib/protection/materials-route";

export const dynamic = "force-dynamic";

const FILE_ID_RE = /^[a-z0-9-]{1,40}$/;

/** Jednokratan link (10 min) za jedan PDF iz preuzimanja putovanja. Najviše 5 preuzimanja po fajlu. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string; fileId: string }> }) {
  const { slug, fileId } = await params;
  if (!FILE_ID_RE.test(fileId)) return jsonError("not_found", 404);
  const opened = await openMaterials(req, slug, "pdf");
  if ("response" in opened) return opened.response;
  const { loaded, user } = opened;
  if (!loaded.purchase || !loaded.parts.downloads.some((d) => d.id === fileId)) return jsonError("not_found", 404);

  const created = await createDownloadToken({ purchaseId: loaded.purchase.id, userId: user.id, slug, fileId });
  if ("error" in created) return jsonError("download_limit", 409);
  const body: PdfDownloadLink = {
    url: `/api/downloads/file?token=${encodeURIComponent(created.token)}`,
    expiresAt: created.expiresAt,
    downloadsLeft: created.downloadsLeft,
  };
  return NextResponse.json(body, { headers: PRIVATE });
}
