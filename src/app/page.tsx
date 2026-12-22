import { getPublishedTrips } from "@/lib/db/trips";
import { TripCarousel } from "@/components/carousel/TripCarousel";
import { TripList } from "@/components/home/TripList";
import { TopBar } from "@/components/ui/TopBar";
import { Footer } from "@/components/ui/Footer";
import { priceInfo } from "@/components/checkout/price";
import { jsonLdScript, siteJsonLd } from "@/lib/seo";
import { sr } from "@/i18n/sr";

export const revalidate = 300;

/** Početna: rečenica o tome šta je ovo, pa putovanja. Telefon: spisak na skrol. Od tableta: vrteška. */
export default async function HomePage() {
  const trips = await getPublishedTrips();
  const prices = trips.map((t) => priceInfo(t));
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(siteJsonLd()) }} />
      <TopBar />
      <main>
        <div className="mx-auto max-w-[1304px] px-4 pt-7 pb-6 md:flex md:items-end md:justify-between md:gap-16 md:px-8 md:pt-8 md:pb-2">
          <h1 className="text-t1 md:max-w-[620px] md:text-d2">{sr.home.headline}</h1>
          <p className="mt-3 text-t4 text-ink-2 md:mt-0 md:max-w-[440px]">{sr.home.intro}</p>
        </div>
        <div className="md:hidden">
          <TripList trips={trips} prices={prices} />
        </div>
        <div className="hidden md:block">
          <TripCarousel trips={trips} prices={prices} />
        </div>
      </main>
      <Footer className="mt-16 md:mt-20" />
    </>
  );
}
