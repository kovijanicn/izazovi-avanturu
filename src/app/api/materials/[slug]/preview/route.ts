import { NextResponse } from "next/server";
import { getMaterialsPreview } from "@/lib/db/materials";
import { getPublishedTrips } from "@/lib/db/trips";

export const revalidate = 300;

/** Pregled je statičan (ISR) za sva objavljena putovanja; nova se renderuju na prvi zahtev. */
export async function generateStaticParams() {
  return (await getPublishedTrips()).map((t) => ({ slug: t.slug }));
}

/** Javni pregled: besplatni dan, brojevi i okvir mape. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const preview = await getMaterialsPreview(slug);
  if (!preview) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(preview);
}
