import { getPublishedTrips } from "@/lib/db/trips";
import { TripCarousel } from "@/components/carousel/TripCarousel";

export const revalidate = 300;

export default async function HomePage() {
  const trips = await getPublishedTrips();
  return <TripCarousel trips={trips} />;
}
