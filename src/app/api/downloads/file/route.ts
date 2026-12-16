import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { loadMaterialsForUser } from "@/lib/db/materials";
import { getTripBySlug } from "@/lib/db/trips";
import { consumeDownloadToken } from "@/lib/protection/downloads";
import { jsonError } from "@/lib/protection/materials-route";
import { stampBuyerPdf } from "@/lib/protection/pdf";
import { contentDisposition, readMaterialFile } from "@/lib/materials/files";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const STATUS = { token_expired: 410, download_limit: 409, forbidden: 403 } as const;

/**
 * Preuzimanje PDF-a modula (token iz `POST /api/materials/[slug]/download/[fileId]`, 10 min, jednom).
 * PDF se pečatira emailom kupca na svakoj strani i u metapodacima u trenutku preuzimanja.
 */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token || token.length > 1000) return jsonError("token_expired", 410);
  const user = await getCurrentUser();
  if (!user) return jsonError("unauthorized", 401);

  const consumed = await consumeDownloadToken(token, user.id);
  if (!consumed.ok) return jsonError(consumed.error, STATUS[consumed.error]);
  if (!consumed.rec.fileId) return jsonError("not_found", 404);

  const loaded = await loadMaterialsForUser(consumed.rec.slug, user.id);
  if (loaded.status !== "ok" || !loaded.purchase) return jsonError("forbidden", 403);
  const file = loaded.parts.downloads.find((d) => d.id === consumed.rec.fileId);
  if (!file) return jsonError("not_found", 404);

  const original = await readMaterialFile(file.storagePath);
  if (!original) {
    console.error("download file missing:", file.storagePath);
    return jsonError("not_found", 404);
  }
  const trip = await getTripBySlug(consumed.rec.slug);
  const bytes = await stampBuyerPdf({
    bytes: original,
    email: user.email,
    orderId: loaded.purchase.id.slice(0, 8).toUpperCase(),
    title: trip ? `${trip.title}: ${file.title}` : file.title,
    slug: consumed.rec.slug,
  });
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": contentDisposition(file.fileName),
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
