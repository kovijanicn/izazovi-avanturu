import { adminErrorResponse, adminJson, requireAdmin } from "@/lib/admin";
import { listAdminLocks } from "@/lib/protection/admin";

export const dynamic = "force-dynamic";

/** Zaključavanja naloga (prekoračeni limiti, deljenje). */
export async function GET() {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  try {
    return adminJson(await listAdminLocks());
  } catch (err) {
    return adminErrorResponse(err);
  }
}
