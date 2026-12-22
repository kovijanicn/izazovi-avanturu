import { getPublishedTrips } from "@/lib/db/trips";
import { TripCarousel } from "@/components/carousel/TripCarousel";
import { PhoneHome } from "@/components/home/PhoneHome";
import { homeStory } from "@/content/home-story";
import { priceInfo } from "@/components/checkout/price";
import { jsonLdScript, siteJsonLd } from "@/lib/seo";

export const revalidate = 300;

export default async function HomePage() {
  const trips = await getPublishedTrips();
  // Telefon: prvo putovanje koje ima prave kadrove (primeri sa crtežima se ne prikazuju).
  const featured = trips.find((t) => homeStory[t.slug]);
  const frames = featured && homeStory[featured.slug];
  const carousel = <TripCarousel trips={trips} prices={trips.map((t) => priceInfo(t))} />;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(siteJsonLd()) }} />
      {featured && frames ? (
        <>
          <div className="md:hidden">
            <PhoneHome trip={featured} price={priceInfo(featured)} frames={frames} />
          </div>
          <div className="hidden md:block">{carousel}</div>
        </>
      ) : (
        carousel
      )}
    </>
  );
}
