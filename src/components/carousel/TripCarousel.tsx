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
import { btnPrimary } from "@/components/ui/button";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import type { PriceInfo } from "@/components/checkout/types";
import { TripCard } from "./TripCard";
import { SPRING, geometryFor, initialGeometry, mod, wrapDelta, type Geometry } from "./coverflow";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Početna od tableta: kružna coverflow vrteška putovanja (telefon ima spisak, `home/TripList`).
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
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // uspravno: stranica skroluje
      const delta = e.deltaX;
      e.preventDefault();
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

  if (total === 0) return <p className="px-8 py-24 text-t4 text-ink-2">{sr.home.empty}</p>;

  const current = trips[active];
  const price = prices[active];
  const arrow =
    "grid size-13 place-items-center rounded-[var(--radius-control)] text-ink shadow-[inset_0_0_0_1.5px_var(--hairline)] transition-colors hover:bg-fill";

  return (
    <div className="relative overflow-x-clip">
      <motion.div
        ref={regionRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={sr.home.carouselLabel}
        className="carousel-height relative mt-4 w-full shrink-0 cursor-grab touch-pan-y select-none active:cursor-grabbing"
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

      {/* Ispod vrteške: strelice, šta je izabrano, cena i dugme. */}
      <div className="mx-auto mt-3 grid max-w-[1304px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-6 px-8 lg:gap-8">
        <div className="flex gap-2">
          <button type="button" aria-label={sr.home.prev} onClick={() => goTo(positionRef.current - 1)} className={arrow}>
            <ChevronLeftIcon className="size-6" />
          </button>
          <button type="button" aria-label={sr.home.next} onClick={() => goTo(positionRef.current + 1)} className={arrow}>
            <ChevronRightIcon className="size-6" />
          </button>
        </div>
        <div aria-live="polite" className="min-w-0">
          <p className="truncate text-t4 font-bold">
            {current.title}, {current.country}
          </p>
          <p className="truncate text-t5 text-ink-2 tabular-nums">{current.dateLabel}</p>
        </div>
        <div className="flex items-center gap-6">
          <p className="flex items-baseline gap-2 tabular-nums">
            {price.original && (
              <s className="text-t5 text-ink-2">
                <span className="sr-only">{sr.trip.oldPrice}: </span>
                {price.original}
              </s>
            )}
            <span className="text-d3 font-bold">{price.current}</span>
          </p>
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
        </div>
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
    </div>
  );
}
