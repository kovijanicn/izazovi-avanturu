import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { buildOverview } from "@/lib/db/materials";
import { openMaterials, PRIVATE } from "@/lib/protection/materials-route";

export const dynamic = "force-dynamic";

/** Pregled kupljenog putovanja BEZ teksta dana (tekst stiže dan po dan iz `/day/[n]`). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const opened = await openMaterials(req, slug, "overview");
  if ("response" in opened) return opened.response;
  return NextResponse.json(await buildOverview(opened.loaded, opened.user), { headers: PRIVATE });
}
