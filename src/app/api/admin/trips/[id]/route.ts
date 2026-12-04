import { adminErrorResponse, adminJson, invalidBody, requireAdmin, revalidateTrip } from "@/lib/admin";
import { deleteAdminTrip, getAdminTrip, updateAdminTrip } from "@/lib/db/admin";
import { adminTripPatchSchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const trip = await getAdminTrip((await params).id).catch((e) => e as Error);
  if (trip instanceof Error) return adminErrorResponse(trip);
  return trip ? adminJson(trip) : adminJson({ error: "not_found" }, 404);
}

export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await requireAdmin({ write: true });
  if ("response" in auth) return auth.response;
  const parsed = adminTripPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalidBody(parsed.error);
  try {
    const { trip, oldSlug } = await updateAdminTrip((await params).id, parsed.data);
    revalidateTrip(trip.slug, oldSlug);
    return adminJson(trip);
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const auth = await requireAdmin({ write: true });
  if ("response" in auth) return auth.response;
  try {
    revalidateTrip(await deleteAdminTrip((await params).id));
    return adminJson({ ok: true });
  } catch (err) {
    return adminErrorResponse(err);
  }
}
