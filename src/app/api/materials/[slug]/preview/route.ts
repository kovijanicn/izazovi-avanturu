import { NextResponse } from "next/server";
import { getMaterialsPreview } from "@/lib/db/materials";

export const revalidate = 300;

/** Javni pregled: besplatni dan, brojevi i okvir mape. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const preview = await getMaterialsPreview(slug);
  if (!preview) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(preview);
}
