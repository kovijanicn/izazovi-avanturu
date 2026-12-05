import { NextResponse, type NextRequest } from "next/server";
import { requirePartner } from "@/lib/merch/access";
import { ordersToCsv } from "@/lib/merch/csv";
import { invalid, merchErrorResponse } from "@/lib/merch/http";
import { listOrders } from "@/lib/merch/orders";
import { listQuerySchema } from "@/lib/merch/validation";

export const dynamic = "force-dynamic";

/** CSV porudžbina (filteri kao na listi). */
export async function GET(req: NextRequest) {
  const auth = await requirePartner();
  if ("response" in auth) return auth.response;
  const parsed = listQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return invalid(parsed.error);
  try {
    const csv = ordersToCsv(await listOrders({ ...parsed.data, limit: parsed.data.limit ?? 500 }));
    const date = new Date().toISOString().slice(0, 10);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="merch-porudzbine-${date}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return merchErrorResponse(err);
  }
}
