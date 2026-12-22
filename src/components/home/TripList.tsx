import Image from "next/image";
import Link from "next/link";
import type { Trip } from "@/types";
import type { PriceInfo } from "@/components/checkout/types";
import { sr } from "@/i18n/sr";
import { btnPrimary } from "@/components/ui/button";
import { ChevronRightIcon } from "@/components/ui/icons";

function Price({ price, className = "" }: { price: PriceInfo; className?: string }) {
  return (
    <span className={className}>
      {price.current}
      {price.original && (
        <s className="ml-2 text-t6 font-normal text-ink-2">
          <span className="sr-only">{sr.trip.oldPrice}: </span>
          {price.original}
        </s>
      )}
    </span>
  );
}

/** Početna na telefonu: jedno putovanje krupno, ostala u spisku. Samo skrol, ništa se ne prevlači. */
export function TripList({ trips, prices }: { trips: Trip[]; prices: PriceInfo[] }) {
  const [first, ...rest] = trips;
  if (!first) return <p className="px-4 py-20 text-t4 text-ink-2">{sr.home.empty}</p>;
  return (
    <div>
      <article>
        <Link href={`/trip/${first.slug}`} className="relative block aspect-[4/5] max-h-[48svh] w-full overflow-hidden bg-fill">
          <Image
            src={first.coverImage}
            alt={sr.trip.coverAlt(first.title, first.region)}
            fill
            fetchPriority="high"
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_50%,var(--color-photo-shade)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 p-4 pb-5 text-on-photo">
            <h2 className="font-display text-[76px] leading-[0.86] font-extrabold">{first.title}</h2>
            <p className="mt-2 text-t4">{first.region}</p>
          </div>
        </Link>
        <div className="px-4 pt-4">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-t4">{first.dateLabel}</p>
            <Price price={prices[0]} className="text-t3 font-bold" />
          </div>
          <Link href={`/trip/${first.slug}`} className={`${btnPrimary} mt-4 h-14 w-full`}>
            {sr.home.viewTrip}
          </Link>
        </div>
      </article>

      {rest.length > 0 && (
        <section aria-labelledby="more-trips" className="px-4 pt-12">
          <h2 id="more-trips" className="text-t2">
            {sr.home.moreTrips}
          </h2>
          <ul className="mt-3 divide-y divide-hairline border-y border-hairline">
            {rest.map((t, i) => (
              <li key={t.id}>
                <Link href={`/trip/${t.slug}`} className="flex items-center gap-4 py-3 active:bg-fill">
                  <span className="relative h-22 w-22 shrink-0 overflow-hidden rounded-[var(--radius-inner)] bg-fill">
                    <Image src={t.coverImage} alt="" fill sizes="88px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-t4 leading-snug font-bold">{t.title}</span>
                    <span className="block text-t5 text-ink-2">{t.dateLabel}</span>
                    <Price price={prices[i + 1]} className="mt-0.5 block text-t5 font-semibold" />
                  </span>
                  <ChevronRightIcon className="size-5 shrink-0 text-ink-2" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
