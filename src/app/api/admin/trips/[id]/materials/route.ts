import { adminErrorResponse, adminJson, invalidBody, requireAdmin, revalidateTrip } from "@/lib/admin";
import { getAdminMaterials, replaceAdminMaterials } from "@/lib/db/admin";
import { adminMaterialsSchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  try {
    const m = await getAdminMaterials((await params).id);
    return m ? adminJson(m) : adminJson({ error: "not_found" }, 404);
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function PUT(req: Request, { params }: Ctx) {
  const auth = await requireAdmin({ write: true });
  if ("response" in auth) return auth.response;
  const parsed = adminMaterialsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalidBody(parsed.error);
  try {
    const id = (await params).id;
    const slug = await replaceAdminMaterials(id, parsed.data);
    revalidateTrip(slug);
    return adminJson(await getAdminMaterials(id));
  } catch (err) {
    return adminErrorResponse(err);
  }
}
