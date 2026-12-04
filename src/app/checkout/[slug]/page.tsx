import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedTrips, getTripBySlug } from "@/lib/db/trips";
import { sr } from "@/i18n/sr";
import { BlurredBackdrop } from "@/components/carousel/BlurredBackdrop";
import { TopBar } from "@/components/ui/TopBar";
import { CheckoutRoute } from "@/components/checkout/CheckoutRoute";
import { priceInfo } from "@/components/checkout/price";

export const revalidate = 300;

export const metadata: Metadata = { title: sr.checkout.dialogLabel, robots: { index: false } };

export async function generateStaticParams() {
  const trips = await getPublishedTrips();
  return trips.map((t) => ({ slug: t.slug }));
}

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const trip = await getTripBySlug(slug);
  if (!trip) notFound();

  return (
    <main className="relative isolate min-h-dvh">
      <BlurredBackdrop src={trip.coverImage} id={trip.id} fixed />
      <TopBar />
      <div className="px-5 pt-10 text-center md:pt-16">
        <p className="text-[13px] text-white/60">{trip.country}</p>
        <h1 className="mt-1 text-[32px] font-semibold title-tight md:text-[40px]">{trip.title}</h1>
      </div>
      <CheckoutRoute
        trip={{ id: trip.id, slug: trip.slug, title: trip.title, region: trip.region, coverImage: trip.coverImage }}
        price={priceInfo(trip)}
      />
    </main>
  );
}
