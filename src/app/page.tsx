import { getPublishedTrips } from "@/lib/db/trips";
import { TripCarousel } from "@/components/carousel/TripCarousel";
import { priceInfo } from "@/components/checkout/price";
import { jsonLdScript, siteJsonLd } from "@/lib/seo";

export const revalidate = 300;

export default async function HomePage() {
  const trips = await getPublishedTrips();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(siteJsonLd()) }} />
      <TripCarousel trips={trips} prices={trips.map((t) => priceInfo(t))} />
    </>
  );
}
