"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Trip } from "@/types";
import type { StoryFrame } from "@/content/home-story";
import type { PriceInfo } from "@/components/checkout/types";
import { sr } from "@/i18n/sr";
import { btnPrimary } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { TabBar } from "./TabBar";

/**
 * Početna na telefonu: kadrovi sa puta preko celog ekrana, kao Instagram stories
 * (prevlačenje ili dodir levo/desno; nema samostalnog napredovanja). Naziv, cena i dugme stoje mirno.
 */
export function PhoneHome({ trip, price, frames }: { trip: Trip; price: PriceInfo; frames: StoryFrame[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  /** Dokle su kadrovi učitani: uvek samo jedan unapred, da početna bude laka na mobilnom internetu. */
  const [loaded, setLoaded] = useState(1);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: ((i + frames.length) % frames.length) * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <main className="flex h-dvh flex-col bg-bg">
      <div className="relative min-h-0 flex-1 overflow-hidden bg-black text-on-photo">
        <div
          ref={track}
          role="region"
          aria-roledescription="carousel"
          aria-label={sr.home.storyLabel(trip.title)}
          className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
          onScroll={(e) => {
            const i = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth);
            setActive(i);
            setLoaded((n) => Math.max(n, i + 1));
          }}
          onClick={(e) => go(active + (e.clientX < e.currentTarget.clientWidth / 3 ? -1 : 1))}
        >
          {frames.map((f, i) => (
            <div key={f.src} className="relative h-full w-full shrink-0 snap-start snap-always">
              {i <= loaded && <Image
                src={f.src}
                alt={f.caption}
                fill
                fetchPriority={i === 0 ? "high" : "auto"}
                // Slika je položena, a kadar uspravan: treba šira verzija od širine ekrana (1920 px na telefonu).
                sizes="(max-width: 767px) 620px, 1px"
                quality={70}
                className="object-cover"
                style={{ objectPosition: f.focus }}
              />}
            </div>
          ))}
        </div>

        {/* Zatamnjenje samo iza teksta. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-[linear-gradient(180deg,rgb(0_0_0/0.5),transparent)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] bg-[linear-gradient(180deg,transparent,rgb(0_0_0/0.5)_45%,rgb(0_0_0/0.82))]" />

        <div className="pointer-events-none absolute inset-x-0 top-0 px-4 pt-[calc(var(--safe-top)+10px)]">
          <div aria-hidden className="flex gap-1">
            {frames.map((f, i) => (
              <span key={f.src} className={`h-[3px] flex-1 rounded-full transition-colors ${i <= active ? "bg-white" : "bg-white/35"}`} />
            ))}
          </div>
          <div className="mt-1 flex items-center justify-between">
            <p className="text-t4 font-semibold">{sr.nav.logo}</p>
            <ThemeToggle className="pointer-events-auto -mr-3 grid size-12 place-items-center text-on-photo" />
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-4 pb-5">
          <p aria-live="polite" className="text-t5">
            {frames[active]?.caption}
          </p>
          <h1 className="mt-1 text-[50px] leading-none font-semibold tracking-[-0.025em]">{trip.title}</h1>
          <p className="mt-2 text-t4">
            {trip.region}, {trip.dateLabel.replace(" · ", ", ")}
          </p>
          <Link href={`/trip/${trip.slug}`} className={`${btnPrimary} pointer-events-auto mt-5 h-14 w-full justify-between`}>
            <span>{sr.home.viewTrip}</span>
            <span className="tabular-nums">
              {price.original && (
                <s className="mr-2 font-normal opacity-70">
                  <span className="sr-only">{sr.trip.oldPrice}: </span>
                  {price.original}
                </s>
              )}
              {price.current}
            </span>
          </Link>
          <p className="mt-3 text-center text-t5">{sr.home.whatIsIt}</p>
        </div>
      </div>
      <TabBar />
    </main>
  );
}
