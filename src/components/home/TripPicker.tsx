"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Trip } from "@/types";
import type { PriceInfo } from "@/components/checkout/types";
import { cardVideo } from "@/content/home-story";
import { CardVideo } from "@/components/trip/CardVideo";
import { sr } from "@/i18n/sr";
import { btnPrimary } from "@/components/ui/button";
import { TopBar } from "@/components/ui/TopBar";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Logo } from "@/components/ui/Logo";
import { lastTrip, openTrip } from "@/components/ui/morph";
import { MyTripsLink } from "@/components/ui/MainTabs";
import { useIsoLayoutEffect } from "@/components/ui/useIsoLayoutEffect";

/** Razmak između početaka dve susedne kartice. */
function step(track: HTMLElement | null) {
  const [a, b] = Array.from(track?.children ?? []) as HTMLElement[];
  return a && b ? b.offsetLeft - a.offsetLeft : track?.clientWidth || 1;
}

/**
 * Na računaru poslednja kartica stoji ispred prve (`md:-order-1`), da se putovanja vide sa obe strane.
 * Mesto kartice u nizu je zato pomereno za jedan.
 */
const lead = (total: number) => (total > 2 && window.matchMedia("(min-width: 768px)").matches ? 1 : 0);
const placeOf = (i: number, total: number) => (i + lead(total)) % total;
const cardAt = (place: number, total: number) => (Math.max(0, Math.min(total - 1, place)) - lead(total) + total) % total;

function showPlace(track: HTMLElement | null, i: number) {
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  track?.scrollTo({ left: i * step(track), behavior: smooth ? "smooth" : "auto" });
}

/**
 * Početna: biranje putovanja. Na telefonu kartica je velika kao story, na računaru šira;
 * sledeća uvek malo viri sa strane (mere: `.picker-scene` u globals.css).
 * Na aktivnoj kartici ide snimak bez zvuka, a isti kadar je zamućen i posvetljen u pozadini.
 */
export function TripPicker({ trips, prices }: { trips: Trip[]; prices: PriceInfo[] }) {
  const router = useRouter();
  const track = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);
  /** Putovanje čiji se snimak stvarno pušta (tek tada platno u pozadini pokriva fotografiju). */
  const [playing, setPlaying] = useState<string | null>(null);
  const trip = trips[active];
  const price = prices[active];

  const total = trips.length;
  const go = (i: number) => showPlace(track.current, placeOf(i, total));
  /** Kartica ka kojoj vrteška upravo klizi: brzi uzastopni klikovi se broje od nje, a ne od one koja se još vidi. */
  const heading = useRef({ i: 0, until: 0 });
  const move = useCallback(
    (by: number) => {
      const from = performance.now() < heading.current.until ? heading.current.i : placeOf(active, total);
      const i = Math.max(0, Math.min(total - 1, from + by));
      heading.current = { i, until: performance.now() + 700 };
      showPlace(track.current, i);
    },
    [active, total],
  );

  // Strelice postoje samo na računaru; tamo niz počinje poslednjim putovanjem.
  const first = total > 2 ? total - 1 : 0;
  const ends = { left: active === first, right: active === (first - 1 + total) % total };

  // Računar: strelice na tastaturi.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault();
      move(e.key === "ArrowRight" ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move]);

  // Povratak sa stranice putovanja: stani na kartici sa koje se otišlo.
  useIsoLayoutEffect(() => {
    const i = trips.findIndex((t) => t.slug === lastTrip());
    const el = track.current;
    if (!el) return;
    // Do sada je prvu karticu na sredini držao CSS (`.picker-loop`); odavde je drži položaj skrola.
    el.dataset.ready = "";
    el.scrollLeft = placeOf(Math.max(0, i), trips.length) * step(el);
  }, [trips]);

  /** Otvara putovanje iz kartice; Ctrl/Cmd klik ostaje običan link. */
  const open = (e: React.MouseEvent, slug: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openTrip(router, slug);
  };

  return (
    <main className="picker-scene relative isolate flex h-dvh flex-col overflow-hidden pb-[calc(var(--safe-bottom)+68px)] md:min-h-[600px] md:pb-[calc(var(--safe-bottom)+20px)]">
      <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
        {trips.map((t, i) =>
          Math.abs(i - active) > 1 && Math.abs(i - active) < total - 1 ? null : (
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

      <div className="shrink-0 px-4 pt-[calc(var(--safe-top)+10px)] md:hidden">
        <div aria-hidden className="flex gap-1">
          {trips.map((t, i) => (
            <span key={t.id} className={`h-[3px] flex-1 rounded-full bg-ink transition-opacity ${i === active ? "" : "opacity-25"}`} />
          ))}
        </div>
        <div className="flex h-15 items-center">
          <Logo className="mr-auto" />
          <MyTripsLink />
          <ThemeToggle className="-mr-3 grid size-12 shrink-0 place-items-center" />
        </div>
      </div>

      <TopBar className="max-md:hidden" />

      <div className="relative flex min-h-0 flex-1 md:mt-3">
      <div
        ref={track}
        role="region"
        aria-roledescription="carousel"
        aria-label={sr.home.carouselLabel}
        className={`no-scrollbar relative flex min-h-0 flex-1 snap-x snap-mandatory gap-(--gap) overflow-x-auto overscroll-x-contain scroll-px-(--side) px-(--side) ${total > 2 ? "picker-loop" : ""}`}
        onScroll={() => setActive(cardAt(Math.round((track.current?.scrollLeft ?? 0) / step(track.current)), total))}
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
            className="relative h-full w-full shrink-0 snap-center snap-always md:nth-[n+3]:last:-order-1 overflow-hidden rounded-[var(--radius-panel)] bg-fill text-on-photo"
          >
            <Image
              src={t.coverImage}
              alt={sr.trip.coverAlt(t.title, t.region)}
              fill
              draggable={false}
              fetchPriority={i === 0 ? "high" : "auto"}
              loading={i < 2 ? "eager" : "lazy"}
              sizes="(max-width: 767px) 620px, 1100px"
              quality={70}
              className="object-cover"
            />
            {i === active && cardVideo[t.slug] && (
              <CardVideo slug={t.slug} {...cardVideo[t.slug]} canvas={backdrop} onPlaying={(on) => setPlaying(on ? t.id : null)} />
            )}
            <div className={`absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgb(0_0_0/0.8))] px-5 pt-28 pb-5 transition-opacity duration-300 md:px-10 md:pt-40 md:pb-9 ${i === active ? "" : "md:opacity-0"}`}>
              <h2 data-trip-title className="w-fit text-[min(44px,11.5vw)] md:text-d1 leading-[1.02] font-semibold tracking-[-0.025em]">{t.title}</h2>
              <p className="mt-2 text-t4 md:text-d3 md:font-normal">{t.region}</p>
              <p className="text-t5 md:mt-1 md:text-t4">{t.dateLabel.replace(" · ", ", ")}</p>
            </div>
          </Link>
        ))}
      </div>
        <ArrowButton side="left" label={ends.left ? "" : sr.home.showTrip(trips[(active - 1 + total) % total].title)} onClick={() => move(-1)} />
        <ArrowButton
          side="right"
          label={ends.right ? "" : sr.home.showTrip(trips[(active + 1) % total].title)}
          onClick={() => move(1)}
        />
      </div>

      <div className="mx-auto w-full shrink-0 px-(--side) pt-3 pb-3 md:max-w-[380px] md:px-0 md:pt-5">
        <Link href={`/trip/${trip.slug}`} onClick={(e) => open(e, trip.slug)} className={`${btnPrimary} h-12 w-full gap-3 md:h-14`}>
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

/** Računar: velika strelica na ivici kartice. Na prvom i poslednjem putovanju je nema. */
function ArrowButton({ side, label, onClick }: { side: "left" | "right"; label: string; onClick: () => void }) {
  if (!label) return null;
  const Icon = side === "left" ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`picker-arrow absolute top-1/2 hidden size-14 -translate-y-1/2 place-items-center rounded-full bg-elevated text-ink shadow-[0_2px_10px_rgb(0_0_0/0.22)] transition-colors hover:bg-fill-2 md:grid ${
        side === "left" ? "left-[calc(var(--side)-28px)]" : "right-[calc(var(--side)-28px)]"
      }`}
    >
      <Icon className="size-6" />
    </button>
  );
}
