import type { Metadata } from "next";
import { getPublishedTrips } from "@/lib/db/trips";
import { PhonePicker } from "@/components/home/PhonePicker";
import { priceInfo } from "@/components/checkout/price";

/** PRIVREMENO: druga varijanta početne za poređenje. Obrisati kad art direktor izabere. */
export const metadata: Metadata = { robots: { index: false, follow: false } };
export const revalidate = 300;

export default async function ProbaPage() {
  const trips = await getPublishedTrips();
  if (trips.length === 0) return null;
  return (
    <div className="mx-auto max-w-[480px]">
      <PhonePicker trips={trips} prices={trips.map((t) => priceInfo(t))} layout="framed" />
    </div>
  );
}
