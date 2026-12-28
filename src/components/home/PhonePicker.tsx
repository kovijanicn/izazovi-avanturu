"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Trip } from "@/types";
import type { PriceInfo } from "@/components/checkout/types";
import { homeStory } from "@/content/home-story";
import { sr } from "@/i18n/sr";
import { btnPrimary } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { TabBar } from "./TabBar";

/**
 * Početna na telefonu: biranje putovanja (jedna kartica = jedno putovanje) u veličini story-ja.
 * `big`: kartica je skoro ceo ekran, sa strane viri sledeće putovanje.
 * `framed`: fotografija aktivnog putovanja je preko celog ekrana, a kartica stoji u širokom okviru.
 */
export function PhonePicker({ trips, prices, layout }: { trips: Trip[]; prices: PriceInfo[]; layout: "big" | "framed" }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const framed = layout === "framed";
  const side = framed ? 64 : 26;
  const gap = framed ? 20 : 10;
  const trip = trips[active];
  const price = prices[active];

  const step = () => (track.current ? track.current.clientWidth - 2 * side + gap : 1);
  const go = (i: number) => {
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.current?.scrollTo({ left: i * step(), behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <main className="flex h-dvh flex-col bg-bg">
      <div className={`relative isolate flex min-h-0 flex-1 flex-col overflow-hidden ${framed ? "bg-black text-on-photo" : ""}`}>
        {framed && (
          <div aria-hidden className="absolute inset-0 -z-10">
            {trips.map((t, i) =>
              Math.abs(i - active) > 1 ? null : (
                <Image
                  key={t.id}
                  src={homeStory[t.slug]?.[0].src ?? t.coverImage}
                  alt=""
                  fill
                  sizes="(max-width: 767px) 620px, 1px"
                  quality={70}
                  className={`object-cover transition-opacity duration-500 motion-reduce:transition-none ${i === active ? "opacity-100" : "opacity-0"}`}
                />
              ),
            )}
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/0.45),rgb(0_0_0/0.15)_30%,rgb(0_0_0/0.75))]" />
          </div>
        )}

        <div className="shrink-0 px-4 pt-[calc(var(--safe-top)+10px)]">
          <div aria-hidden className="flex gap-1">
            {trips.map((t, i) => (
              <span
                key={t.id}
                className={`h-[3px] flex-1 rounded-full bg-current transition-opacity ${i === active ? "" : "opacity-30"}`}
              />
            ))}
          </div>
          <div className="mt-1 flex items-center justify-between">
            <p className="text-t4 font-semibold">{sr.nav.logo}</p>
            <ThemeToggle className="-mr-3 grid size-12 place-items-center" />
          </div>
        </div>

        <div
          ref={track}
          role="region"
          aria-roledescription="carousel"
          aria-label={sr.home.carouselLabel}
          className={`no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain ${framed ? "my-8" : "mt-1"}`}
          style={{ paddingInline: side, gap, scrollPaddingInline: side }}
          onScroll={() => setActive(Math.max(0, Math.min(trips.length - 1, Math.round((track.current?.scrollLeft ?? 0) / step()))))}
        >
          {trips.map((t, i) => (
            <Link
              key={t.id}
              href={`/trip/${t.slug}`}
              draggable={false}
              aria-label={i === active ? sr.home.openTrip(t.title) : sr.home.showTrip(t.title)}
              onClick={(e) => {
                if (i === active) return;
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
              <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgb(0_0_0/0.8))] px-5 pt-28 pb-5">
                <h2 className={`${framed ? "text-[34px]" : "text-[44px]"} leading-[1.02] font-semibold tracking-[-0.025em]`}>{t.title}</h2>
                <p className="mt-2 text-t4">{t.region}</p>
                <p className="text-t5">{t.dateLabel.replace(" · ", ", ")}</p>
              </div>
            </Link>
          ))}
        </div>

        <div className={`shrink-0 px-4 ${framed ? "pb-5" : "pt-3 pb-3"}`}>
          <Link href={`/trip/${trip.slug}`} className={`${btnPrimary} h-14 w-full gap-3`}>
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
          <p className="mt-2 text-center text-t5">{sr.home.whatIsIt}</p>
        </div>
      </div>
      <TabBar />
    </main>
  );
}
