import { getPublishedTrips } from "@/lib/db/trips";
import { TripPicker } from "@/components/home/TripPicker";
import { TopBar } from "@/components/ui/TopBar";
import { priceInfo } from "@/components/checkout/price";
import { jsonLdScript, siteJsonLd } from "@/lib/seo";
import { sr } from "@/i18n/sr";

export const revalidate = 300;

export default async function HomePage() {
  const trips = await getPublishedTrips();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(siteJsonLd()) }} />
      {trips.length > 0 ? (
        <TripPicker trips={trips} prices={trips.map((t) => priceInfo(t))} />
      ) : (
        <main className="flex min-h-dvh flex-col">
          <TopBar />
          <p className="m-auto text-t4 text-ink-2">{sr.home.empty}</p>
        </main>
      )}
    </>
  );
}
