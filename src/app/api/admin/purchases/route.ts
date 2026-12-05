import { adminErrorResponse, adminJson, requireAdmin } from "@/lib/admin";
import { listAdminPurchases } from "@/lib/protection/admin";

export const dynamic = "force-dynamic";

/** Kupovine sa pravilom za povraćaj (otvoreni dani, PDF, rok) i oznakom deljenja. */
export async function GET() {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  try {
    return adminJson(await listAdminPurchases());
  } catch (err) {
    return adminErrorResponse(err);
  }
}
