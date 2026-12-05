import { z } from "zod";
import { adminErrorResponse, adminJson, invalidBody, requireAdmin } from "@/lib/admin";
import { refundPurchase } from "@/lib/protection/admin";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ force: z.boolean().optional() }).strict();

/** Povraćaj po pravilu; `force: true` zaobilazi pravilo (admin odlučuje). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin({ write: true });
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return invalidBody(parsed.error);
  try {
    const result = await refundPurchase(id, { force: parsed.data.force });
    if (result.ok) return adminJson(result.purchase);
    if (result.error === "not_eligible") return adminJson({ error: "not_eligible", refund: result.refund }, 409);
    return adminJson({ error: result.error }, result.error === "not_found" ? 404 : 502);
  } catch (err) {
    return adminErrorResponse(err);
  }
}
