import { adminErrorResponse, adminJson, requireAdmin } from "@/lib/admin";
import { protectionStore } from "@/lib/protection/store";

export const dynamic = "force-dynamic";

/** Ručno otključavanje naloga. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin({ write: true });
  if ("response" in auth) return auth.response;
  const { id } = await params;
  try {
    const ok = await protectionStore().unlockById(id, new Date().toISOString());
    return ok ? adminJson({ ok: true }) : adminJson({ error: "not_found" }, 404);
  } catch (err) {
    return adminErrorResponse(err);
  }
}
