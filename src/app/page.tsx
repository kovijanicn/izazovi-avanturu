import { getPublishedTrips } from "@/lib/db/trips";
import { TripCarousel } from "@/components/carousel/TripCarousel";
import { priceInfo } from "@/components/checkout/price";

export const revalidate = 300;

export default async function HomePage() {
  const trips = await getPublishedTrips();
  return <TripCarousel trips={trips} prices={trips.map((t) => priceInfo(t))} />;
}
