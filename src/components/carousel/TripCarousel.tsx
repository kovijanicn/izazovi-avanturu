"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  type AnimationPlaybackControls,
  type PanInfo,
} from "framer-motion";
import type { Trip } from "@/types";
import { sr } from "@/i18n/sr";
import { TopBar } from "@/components/ui/TopBar";
import { btnPrimary } from "@/components/ui/button";
import type { PriceInfo } from "@/components/checkout/types";
import { TripCard } from "./TripCard";
import { StatPills } from "./StatPills";
import { BlurredBackdrop } from "./BlurredBackdrop";
import { StoriesProgress } from "./StoriesProgress";
import { MerchSwitcher } from "@/components/merch/MerchSwitcher";
import { SPRING, geometryFor, initialGeometry, mod, wrapDelta, type Geometry } from "./coverflow";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Početna: kružna coverflow vrteška putovanja (prevlačenje kao Instagram stories).
 * `progress` je neograničena pozicija u krugu; aktivno putovanje je `mod(round(progress), total)`.
 */
export function TripCarousel({ trips, prices }: { trips: Trip[]; prices: PriceInfo[] }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const total = trips.length;

  const progress = useMotionValue(0);
  const geometry = useMotionValue<Geometry>(initialGeometry);
  const [active, setActive] = useState(0);
  const [opening, setOpening] = useState(false);

  const regionRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const animation = useRef<AnimationPlaybackControls | null>(null);
  const panStart = useRef(0);
  const dragged = useRef(false);
  /** Zaokružena (neograničena) pozicija u krugu. */
  const positionRef = useRef(0);

  useMotionValueEvent(progress, "change", (v) => {
    const p = Math.round(v);
    if (p !== positionRef.current) {
      positionRef.current = p;
      setActive(mod(p, total));
    }
  });

  // Merenje širine kartice i izbor rasporeda (mobilni / tablet / desktop).
  useIsoLayoutEffect(() => {
    const el = measureRef.current;
    if (!el) return;
    const update = () => geometry.set(geometryFor(window.innerWidth, el.offsetWidth));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [geometry]);

  // Vraćanje na početnu (bfcache): skloni zatamnjenje.
  useEffect(() => {
    const reset = () => setOpening(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  /** Idi na poziciju u krugu (neograničen broj; npr. −1 je poslednje putovanje). */
  const goTo = useCallback(
    (to: number, velocity = 0) => {
      animation.current?.stop();
      if (reduceMotion) {
        progress.set(to);
        return;
      }
      animation.current = animate(progress, to, { ...SPRING, velocity });
    },
    [progress, reduceMotion],
  );

  const open = useCallback(
    (index: number) => {
      const href = `/trip/${trips[index].slug}`;
      if (reduceMotion) {
        router.push(href);
        return;
      }
      setOpening(true);
      router.prefetch(href);
      window.setTimeout(() => router.push(href), 260);
    },
    [reduceMotion, router, trips],
  );

  useEffect(() => {
    const t = trips[active];
    if (t) router.prefetch(`/trip/${t.slug}`);
  }, [active, router, trips]);

  // Tastatura: ←/→ i Enter.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest("input, textarea, select, [contenteditable=true]")) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goTo(positionRef.current + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goTo(positionRef.current - 1);
      } else if (e.key === "Enter" && (!target || target === document.body)) {
        e.preventDefault();
        open(mod(positionRef.current, total));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, open, total]);

  // Točkić / trackpad: jedan korak po gestu (debounce).
  useEffect(() => {
    const el = regionRef.current;
    if (!el) return;
    let acc = 0;
    let locked = false;
    let quiet: number | undefined;
    const onWheel = (e: WheelEvent) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.preventDefault();
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => {
        acc = 0;
        locked = false;
      }, 180);
      if (locked) return;
      acc += delta;
      if (Math.abs(acc) > 40) {
        goTo(positionRef.current + Math.sign(acc));
        locked = true;
        acc = 0;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.clearTimeout(quiet);
    };
  }, [goTo]);

  const unit = () => Math.max(160, geometry.get().cardWidth || 300);

  const onPanStart = () => {
    animation.current?.stop();
    panStart.current = progress.get();
    dragged.current = true;
  };

  const onPan = (_: PointerEvent, info: PanInfo) => {
    // Krug nema krajeve, pa nema ni gumenog otpora.
    progress.set(panStart.current - info.offset.x / unit());
  };

  const onPanEnd = (_: PointerEvent, info: PanInfo) => {
    const w = unit();
    const base = Math.round(panStart.current);
    const dx = info.offset.x;
    const vx = info.velocity.x;
    let target = base;
    if (Math.abs(vx) > 500) {
      // Brz potez: bar jedna kartica, jači potez može da preskoči više.
      target = base - Math.sign(vx) * Math.max(1, Math.round(Math.abs(dx) / w));
    } else if (Math.abs(dx) > 0.2 * w) {
      target = base - Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / w));
    }
    goTo(target, -vx / w);
  };

  const onActivate = (index: number, e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (dragged.current) return;
    const position = positionRef.current;
    if (index !== mod(position, total)) goTo(position + wrapDelta(index - position, total));
    else open(index);
  };

  if (total === 0) {
    return (
      <main className="flex min-h-dvh flex-col">
        <TopBar />
        <p className="m-auto text-t4 text-ink-2">{sr.home.empty}</p>
      </main>
    );
  }

  const current = trips[active];
  const price = prices[active];

  /** Cena aktivnog putovanja + dugme (telefon: plutajuća staklena traka; desktop: u redu sa statistikom). */
  const cta = (
    <>
      <div className="min-w-0">
        <p className="flex items-baseline gap-2 tabular-nums">
          <span className="text-t3 font-semibold">{price.current}</span>
          {price.original && (
            <s className="text-t6 text-ink-2">
              <span className="sr-only">{sr.trip.oldPrice}: </span>
              {price.original}
            </s>
          )}
        </p>
        <p className="text-t6 text-ink-2 md:hidden">{price.onSale ? sr.home.priceNoteSale : sr.home.priceNote}</p>
      </div>
      <Link
        href={`/trip/${current.slug}`}
        onClick={(e) => {
          e.preventDefault();
          open(active);
        }}
        className={btnPrimary}
      >
        {sr.home.viewTrip}
      </Link>
    </>
  );

  return (
    <main className="relative isolate flex h-dvh min-h-[640px] flex-col overflow-hidden">
      <BlurredBackdrop src={current.coverImage} id={current.id} />

      <div className="px-4 pt-[calc(var(--safe-top)+8px)] md:hidden">
        <StoriesProgress total={total} active={active} />
      </div>
      <TopBar className="pt-2 md:pt-[calc(var(--safe-top)+16px)]" />

      <div className="flex min-h-0 flex-1 flex-col justify-center pb-[calc(var(--safe-bottom)+160px)] md:pb-[calc(var(--safe-bottom)+96px)]">
        {/* Naslov (zemlja) i datumi: crossfade. */}
        <div className="grid px-4 text-center" aria-live="polite">
          <AnimatePresence initial={false}>
            <motion.div
              key={`${current.country}|${current.dateLabel}`}
              className="col-start-1 row-start-1"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } }}
              exit={{ opacity: 0, y: -4, transition: { duration: 0.2 } }}
            >
              <h1 className="text-t1 font-semibold md:text-d1">{current.country}</h1>
              <p className="mt-1 text-t5 tabular-nums text-ink-2 md:text-d3 md:font-normal">{current.dateLabel}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Vrteška */}
        <motion.div
          ref={regionRef}
          role="region"
          aria-roledescription="carousel"
          aria-label={sr.home.carouselLabel}
          className="carousel-height relative mt-4 w-full shrink-0 cursor-grab touch-pan-y select-none active:cursor-grabbing md:mt-6"
          onPointerDownCapture={() => {
            dragged.current = false;
          }}
          onPanStart={onPanStart}
          onPan={onPan}
          onPanEnd={onPanEnd}
        >
          {/* Nevidljiva kartica za merenje širine. */}
          <div className="pointer-events-none invisible absolute inset-0 grid place-items-center" aria-hidden>
            <div ref={measureRef} className="card-size" />
          </div>
          {trips.map((trip, i) => (
            <TripCard
              key={trip.id}
              trip={trip}
              index={i}
              total={total}
              progress={progress}
              geometry={geometry}
              active={i === active}
              opening={opening}
              onActivate={onActivate}
            />
          ))}
        </motion.div>

        <div className="mx-auto mt-2 flex w-full max-w-[900px] items-center justify-between gap-6 md:mt-4 md:px-8 lg:px-0">
          <StatPills stats={current.stats} id={current.id} className="min-w-0 flex-1" />
          <div className="hidden shrink-0 items-center gap-4 md:flex">{cta}</div>
        </div>
      </div>

      {/* Prekidač „Rute | Merch": telefon iznad trake sa cenom, desktop na dnu u sredini. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--safe-bottom)+100px)] z-30 flex justify-center md:bottom-[calc(var(--safe-bottom)+24px)]">
        <MerchSwitcher active="trips" className="pointer-events-auto" />
      </div>

      {/* Telefon: plutajuća staklena traka sa cenom. */}
      <div className="glass fixed inset-x-4 bottom-[calc(var(--safe-bottom)+16px)] z-30 flex h-18 items-center justify-between gap-4 rounded-full pr-3 pl-6 md:hidden">
        {cta}
      </div>

      {/* Prelaz ka stranici putovanja: fade. */}
      <AnimatePresence>
        {opening && (
          <motion.div
            key="fade"
            className="pointer-events-none fixed inset-0 z-[200] bg-bg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.26, delay: 0.04 } }}
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
