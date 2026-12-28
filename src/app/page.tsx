import { getPublishedTrips } from "@/lib/db/trips";
import { TripCarousel } from "@/components/carousel/TripCarousel";
import { PhonePicker } from "@/components/home/PhonePicker";
import { priceInfo } from "@/components/checkout/price";
import { jsonLdScript, siteJsonLd } from "@/lib/seo";

export const revalidate = 300;

export default async function HomePage() {
  const trips = await getPublishedTrips();
  const prices = trips.map((t) => priceInfo(t));
  const carousel = <TripCarousel trips={trips} prices={prices} />;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(siteJsonLd()) }} />
      {trips.length > 0 ? (
        <>
          <div className="md:hidden">
            <PhonePicker trips={trips} prices={prices} layout="big" />
          </div>
          <div className="hidden md:block">{carousel}</div>
        </>
      ) : (
        carousel
      )}
    </>
  );
}
