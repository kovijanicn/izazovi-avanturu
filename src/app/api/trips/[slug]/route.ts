import { NextResponse } from "next/server";
import { getPublishedTrips, getTripBySlug } from "@/lib/db/trips";

export const revalidate = 300;

export async function generateStaticParams() {
  return (await getPublishedTrips()).map((t) => ({ slug: t.slug }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const trip = await getTripBySlug(slug);
  if (!trip) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(trip);
}
