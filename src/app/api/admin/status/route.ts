import { getAdminStatus, adminJson } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  return adminJson(await getAdminStatus());
}
