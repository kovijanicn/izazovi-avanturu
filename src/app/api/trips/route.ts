import { NextResponse } from "next/server";
import { getPublishedTrips } from "@/lib/db/trips";

export const revalidate = 300;

export async function GET() {
  const trips = await getPublishedTrips();
  return NextResponse.json(trips);
}
