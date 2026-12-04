import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getMaterialsForUser } from "@/lib/db/materials";

export const dynamic = "force-dynamic";

const SLUG = /^[a-z0-9-]{1,100}$/;
const PRIVATE = { "Cache-Control": "private, no-store" };

/** Puni materijali: samo za prijavljenog korisnika sa aktivnim pristupom. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: PRIVATE });
  if (!SLUG.test(slug)) return NextResponse.json({ error: "not_found" }, { status: 404, headers: PRIVATE });

  const result = await getMaterialsForUser(slug, user.id);
  if (result.status === "not_found") return NextResponse.json({ error: "not_found" }, { status: 404, headers: PRIVATE });
  if (result.status === "forbidden") return NextResponse.json({ error: "forbidden" }, { status: 403, headers: PRIVATE });
  return NextResponse.json(result.materials, { headers: PRIVATE });
}
