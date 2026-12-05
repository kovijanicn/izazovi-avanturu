import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { assembleLoaded, loadMaterialsForUser } from "@/lib/db/materials";
import { getTripBySlug } from "@/lib/db/trips";
import { consumeDownloadToken } from "@/lib/protection/downloads";
import { jsonError } from "@/lib/protection/materials-route";
import { buildBuyerPdf } from "@/lib/protection/pdf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const STATUS = { token_expired: 410, download_limit: 409, forbidden: 403 } as const;

/** Preuzimanje PDF-a po kupcu (token iz `POST /api/materials/[slug]/pdf`, važi 10 min, jednom). */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const user = await getCurrentUser();
  if (!user) return jsonError("unauthorized", 401);

  const consumed = await consumeDownloadToken(decodeURIComponent(token), user.id);
  if (!consumed.ok) return jsonError(consumed.error, STATUS[consumed.error]);

  const loaded = await loadMaterialsForUser(consumed.rec.slug, user.id);
  if (loaded.status !== "ok" || !loaded.purchase) return jsonError("forbidden", 403);
  const trip = await getTripBySlug(consumed.rec.slug);
  const orderId = loaded.purchase.id.slice(0, 8).toUpperCase();
  const bytes = await buildBuyerPdf({
    materials: assembleLoaded(loaded),
    region: trip ? `${trip.region}, ${trip.country}` : null,
    email: user.email,
    orderId,
  });
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${consumed.rec.slug}-blueprint.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
