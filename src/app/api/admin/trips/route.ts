import { adminErrorResponse, adminJson, invalidBody, requireAdmin, revalidateTrip } from "@/lib/admin";
import { createAdminTrip, listAdminTrips } from "@/lib/db/admin";
import { adminTripCreateSchema } from "@/lib/validation/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  try {
    return adminJson(await listAdminTrips());
  } catch (err) {
    return adminErrorResponse(err);
  }
}

export async function POST(req: Request) {
  const auth = await requireAdmin({ write: true });
  if ("response" in auth) return auth.response;
  const parsed = adminTripCreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalidBody(parsed.error);
  try {
    const trip = await createAdminTrip(parsed.data);
    revalidateTrip(trip.slug);
    return adminJson(trip, 201);
  } catch (err) {
    return adminErrorResponse(err);
  }
}
