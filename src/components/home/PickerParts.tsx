"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Trip } from "@/types";
import type { PriceInfo } from "@/components/checkout/types";
import { sr } from "@/i18n/sr";
import { stillFor } from "@/components/trip/clips";
import { lastTrip } from "@/components/ui/morph";
import { btnPrimary } from "@/components/ui/button";

/** Zajedničko za početnu na telefonu (PhonePicker) i računaru (TripCarousel): pozadina i dugme. */

/** Putovanja čiji snimak već ima kadar za pozadinu (posle povratka na početnu to se zna odmah). */
export function useFrames(trips: Trip[]) {
  const [frames, setFrames] = useState<ReadonlySet<string>>(() => new Set(trips.filter((t) => stillFor(t.slug)).map((t) => t.slug)));
  const onFrame = useCallback((slug: string) => setFrames((prev) => (prev.has(slug) ? prev : new Set(prev).add(slug))), []);
  return { frames, onFrame };
}

/** Kartica sa koje se otišlo: početna se odmah crta sa njom u sredini. */
export const startIndex = (trips: Trip[]) => Math.max(0, trips.findIndex((t) => t.slug === lastTrip()));

/** Zamućena slika aktivnog putovanja, sa prelazom u čistu podlogu dole. Dok ide snimak, prati ga kadar po kadar. */
export function PickerBackdrop({
  trips,
  active,
  canvas,
  covered,
}: {
  trips: Trip[];
  active: number;
  canvas: React.RefObject<HTMLCanvasElement | null>;
  /** Snimak aktivnog putovanja ima kadar, pa platno pokriva fotografiju. */
  covered: boolean;
}) {
  const near = (i: number) => Math.min(Math.abs(i - active), trips.length - Math.abs(i - active)) <= 1;
  return (
    <div aria-hidden data-tab-fade className="absolute inset-0 -z-10 overflow-hidden">
      {trips.map((t, i) =>
        near(i) ? (
          <Image
            key={t.id}
            src={t.coverImage}
            alt=""
            fill
            sizes="64px"
            className={`picker-blur object-cover transition-opacity duration-900 ease-in-out motion-reduce:transition-none ${i === active ? "opacity-100" : "opacity-0"}`}
          />
        ) : null,
      )}
      {/* Isti snimak kao na kartici, precrtan na sitno platno: jedan video, uvek u istom kadru. */}
      <canvas
        ref={canvas}
        width={36}
        height={64}
        className={`picker-blur absolute inset-0 size-full transition-opacity duration-900 ease-in-out ${covered ? "opacity-100" : "opacity-0"}`}
      />
      <div className="picker-veil absolute inset-0" />
    </div>
  );
}

/** „Pogledaj putovanje" sa cenom i rečenicom šta se dobija. */
export function PickerButton({ trip, price, onOpen }: { trip: Trip; price: PriceInfo; onOpen: (e: React.MouseEvent) => void }) {
  return (
    <>
      <Link href={`/trip/${trip.slug}`} onClick={onOpen} className={`${btnPrimary} h-12 w-full gap-3 md:h-14`}>
        <span>{sr.home.viewTrip}</span>
        <span className="tabular-nums">
          {price.original && (
            <s className="mr-2 font-normal">
              <span className="sr-only">{sr.trip.oldPrice}: </span>
              {price.original}
            </s>
          )}
          {price.current}
        </span>
      </Link>
      <p className="-mx-4 mt-2 text-center text-t5">{sr.home.whatIsIt}</p>
    </>
  );
}
