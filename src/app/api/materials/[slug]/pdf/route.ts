import { NextResponse, type NextRequest } from "next/server";
import type { PdfDownloadLink } from "@/types";
import { createDownloadToken } from "@/lib/protection/downloads";
import { jsonError, openMaterials, PRIVATE } from "@/lib/protection/materials-route";

export const dynamic = "force-dynamic";

/** Jednokratan link (10 min) za PDF po kupcu. Najviše 5 preuzimanja po kupovini. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const opened = await openMaterials(req, slug, "pdf");
  if ("response" in opened) return opened.response;
  const { loaded, user } = opened;
  if (!loaded.purchase || loaded.parts.days.length === 0) return jsonError("not_found", 404);

  const created = await createDownloadToken({ purchaseId: loaded.purchase.id, userId: user.id, slug });
  if ("error" in created) return jsonError("download_limit", 409);
  const body: PdfDownloadLink = {
    url: `/api/downloads/pdf/${encodeURIComponent(created.token)}`,
    expiresAt: created.expiresAt,
    downloadsLeft: created.downloadsLeft,
  };
  return NextResponse.json(body, { headers: PRIVATE });
}
