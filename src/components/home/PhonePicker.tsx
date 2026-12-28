"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Trip } from "@/types";
import type { PriceInfo } from "@/components/checkout/types";
import { cardVideo } from "@/content/home-story";
import { CardVideo } from "@/components/trip/CardVideo";
import { sr } from "@/i18n/sr";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Logo } from "@/components/ui/Logo";
import { lastTrip, openTrip } from "@/components/ui/morph";
import { MyTripsLink } from "@/components/ui/MainTabs";
import { PickerBackdrop, PickerButton } from "./PickerParts";
import { useIsoLayoutEffect } from "@/components/ui/useIsoLayoutEffect";

/** Koliko sledeće putovanje viri sa strane i razmak između kartica (px). */
const SIDE = 26;
const GAP = 10;

/**
 * Početna na telefonu: biranje putovanja u veličini story-ja (jedna kartica = jedno putovanje).
 * Na aktivnoj kartici ide snimak bez zvuka, a isti kadar je zamućen i posvetljen u pozadini.
 */
export function PhonePicker({ trips, prices }: { trips: Trip[]; prices: PriceInfo[] }) {
  const router = useRouter();
  const track = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);
  /** Putovanje čiji se snimak stvarno pušta (tek tada platno u pozadini pokriva fotografiju). */
  const [playing, setPlaying] = useState<string | null>(null);
  const trip = trips[active];

  const step = () => (track.current ? track.current.clientWidth - 2 * SIDE + GAP : 1);
  const go = (i: number) => {
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.current?.scrollTo({ left: i * step(), behavior: smooth ? "smooth" : "auto" });
  };

  // Povratak sa stranice putovanja: stani na kartici sa koje se otišlo.
  useIsoLayoutEffect(() => {
    const i = trips.findIndex((t) => t.slug === lastTrip());
    if (i > 0 && track.current) track.current.scrollLeft = i * step();
  }, [trips]);

  /** Otvara putovanje iz kartice; Ctrl/Cmd klik ostaje običan link. */
  const open = (e: React.MouseEvent, slug: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openTrip(router, slug);
  };

  return (
    <main data-tab-page="/" className="picker-scene relative isolate flex h-dvh flex-col overflow-hidden pb-[calc(var(--safe-bottom)+68px)]">
      <PickerBackdrop trips={trips} active={active} canvas={backdrop} playing={playing === trip.id} />

      <div className="shrink-0 px-4 pt-[calc(var(--safe-top)+10px)]">
        <div aria-hidden data-tab-fade className="flex gap-1">
          {trips.map((t, i) => (
            <span key={t.id} className={`h-[3px] flex-1 rounded-full bg-ink transition-opacity ${i === active ? "" : "opacity-25"}`} />
          ))}
        </div>
        <div className="flex h-15 items-center">
          <Logo className="mr-auto" />
          <MyTripsLink />
          <div data-tab-fade className="-mr-3">
            <ThemeToggle className="grid size-12 shrink-0 place-items-center" />
          </div>
        </div>
      </div>

      <div
        ref={track}
        data-tab-item
        data-tab-cards={trip.slug}
        role="region"
        aria-roledescription="carousel"
        aria-label={sr.home.carouselLabel}
        className="no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        style={{ paddingInline: SIDE, gap: GAP, scrollPaddingInline: SIDE }}
        onScroll={() => setActive(Math.max(0, Math.min(trips.length - 1, Math.round((track.current?.scrollLeft ?? 0) / step()))))}
      >
        {trips.map((t, i) => (
          <Link
            key={t.id}
            href={`/trip/${t.slug}`}
            data-trip-card={t.slug}
            draggable={false}
            aria-label={i === active ? sr.home.openTrip(t.title) : sr.home.showTrip(t.title)}
            onClick={(e) => {
              if (i === active) return open(e, t.slug);
              e.preventDefault();
              go(i);
            }}
            className="relative h-full w-full shrink-0 snap-center snap-always overflow-hidden rounded-[var(--radius-panel)] bg-fill text-on-photo"
          >
            <Image
              src={t.coverImage}
              alt={sr.trip.coverAlt(t.title, t.region)}
              fill
              draggable={false}
              fetchPriority={i === 0 ? "high" : "auto"}
              loading={i < 2 ? "eager" : "lazy"}
              sizes="(max-width: 767px) 620px, 1px"
              quality={70}
              className="object-cover"
            />
            {i === active && cardVideo[t.slug] && (
              <CardVideo slug={t.slug} tall={cardVideo[t.slug]?.tall} canvas={backdrop} onPlaying={(on) => setPlaying(on ? t.id : null)} />
            )}
            <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgb(0_0_0/0.8))] px-5 pt-28 pb-5">
              <h2 data-trip-title className="w-fit text-[min(44px,11.5vw)] leading-[1.02] font-semibold tracking-[-0.025em]">{t.title}</h2>
              <p className="mt-2 text-t4">{t.region}</p>
              <p className="text-t5">{t.dateLabel.replace(" · ", ", ")}</p>
            </div>
          </Link>
        ))}
      </div>

      <div data-tab-item className="shrink-0 pt-3 pb-3" style={{ paddingInline: SIDE }}>
        <PickerButton trip={trip} price={prices[active]} onOpen={(e) => open(e, trip.slug)} />
      </div>
    </main>
  );
}
