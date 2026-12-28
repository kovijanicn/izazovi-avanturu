"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Trip } from "@/types";
import type { PriceInfo } from "@/components/checkout/types";
import { cardVideo } from "@/content/home-story";
import { sr } from "@/i18n/sr";
import { btnPrimary } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Logo } from "@/components/ui/Logo";
import { lastTrip, openTrip } from "@/components/ui/morph";
import { MyTripsLink } from "@/components/ui/PhoneTabs";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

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
  const price = prices[active];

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
    <main className="picker-scene relative isolate flex h-dvh flex-col overflow-hidden pb-[calc(var(--safe-bottom)+68px)]">
      <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
        {trips.map((t, i) =>
          Math.abs(i - active) > 1 ? null : (
            <Image
              key={t.id}
              src={t.coverImage}
              alt=""
              fill
              sizes="64px"
              className={`picker-blur object-cover transition-opacity duration-500 motion-reduce:transition-none ${i === active ? "opacity-100" : "opacity-0"}`}
            />
          ),
        )}
        {/* Isti snimak kao na kartici, precrtan na sitno platno: jedan video, uvek u istom kadru. */}
        <canvas
          ref={backdrop}
          width={36}
          height={64}
          className={`picker-blur absolute inset-0 size-full transition-opacity duration-500 ${playing === trip.id ? "opacity-100" : "opacity-0"}`}
        />
        <div className="picker-veil absolute inset-0" />
      </div>

      <div className="shrink-0 px-4 pt-[calc(var(--safe-top)+10px)]">
        <div aria-hidden className="flex gap-1">
          {trips.map((t, i) => (
            <span key={t.id} className={`h-[3px] flex-1 rounded-full bg-ink transition-opacity ${i === active ? "" : "opacity-25"}`} />
          ))}
        </div>
        <div className="flex h-[78px] items-center">
          <Logo className="mr-auto" />
          <MyTripsLink />
          <ThemeToggle className="-mr-3 grid size-12 shrink-0 place-items-center" />
        </div>
      </div>

      <div
        ref={track}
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
              <CardVideo src={cardVideo[t.slug]!} canvas={backdrop} onPlaying={(on) => setPlaying(on ? t.id : null)} />
            )}
            <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgb(0_0_0/0.8))] px-5 pt-28 pb-5">
              <h2 data-trip-title className="w-fit text-[min(44px,11.5vw)] leading-[1.02] font-semibold tracking-[-0.025em]">{t.title}</h2>
              <p className="mt-2 text-t4">{t.region}</p>
              <p className="text-t5">{t.dateLabel.replace(" · ", ", ")}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="shrink-0 pt-3 pb-3" style={{ paddingInline: SIDE }}>
        <Link href={`/trip/${trip.slug}`} onClick={(e) => open(e, trip.slug)} className={`${btnPrimary} h-12 w-full gap-3`}>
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
      </div>
    </main>
  );
}

/**
 * Snimak na kartici. Ne učitava se na desktopu, uz „smanji pokrete" ni uz štednju podataka;
 * tada, i kad snimak ne može da se pusti, ostaje naslovna fotografija.
 */
function CardVideo({ src, canvas, onPlaying }: { src: string; canvas: React.RefObject<HTMLCanvasElement | null>; onPlaying: (on: boolean) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const report = useRef(onPlaying);
  useEffect(() => {
    report.current = onPlaying;
  });

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData || !window.matchMedia("(max-width: 767px) and (prefers-reduced-motion: no-preference)").matches) return;

    const draw = () => {
      const ctx = canvas.current?.getContext("2d");
      if (ctx && el.readyState >= 2 && !el.paused) ctx.drawImage(el, 0, 0, ctx.canvas.width, ctx.canvas.height);
    };
    const onPlay = () => {
      draw();
      setVisible(true);
      report.current(true);
    };
    el.addEventListener("playing", onPlay);
    el.src = src;
    el.play().catch(() => {});
    // Deset sličica u sekundi je dovoljno: pozadina je potpuno zamućena.
    const timer = window.setInterval(draw, 100);
    const onVisibility = () => {
      if (document.visibilityState === "visible") el.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      el.removeEventListener("playing", onPlay);
      el.removeAttribute("src");
      el.load();
      report.current(false);
    };
  }, [src, canvas]);

  return (
    <video
      ref={video}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden
      tabIndex={-1}
      className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ${visible ? "opacity-100" : "opacity-0"}`}
    />
  );
}
