"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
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
import type { PriceInfo } from "@/components/checkout/types";
import { TripCard } from "./TripCard";
import { useIsoLayoutEffect } from "@/components/ui/useIsoLayoutEffect";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { CardVideo } from "@/components/trip/CardVideo";
import { PickerBackdrop, PickerButton } from "@/components/home/PickerParts";
import { cardVideo } from "@/content/home-story";
import { lastTrip, openTrip } from "@/components/ui/morph";
import { SPRING, geometryFor, initialGeometry, mod, wrapDelta, type Geometry } from "./coverflow";

/**
 * Početna na računaru i tabletu: putovanja u krug, kartica iza kartice. Menja se strelicama, tastaturom,
 * točkićem, prevlačenjem ili klikom na bočnu karticu. Na aktivnoj ide snimak, isti kadar je zamućen u pozadini.
 * `progress` je neograničena pozicija u krugu; aktivno putovanje je `mod(round(progress), total)`.
 */
export function TripCarousel({ trips, prices }: { trips: Trip[]; prices: PriceInfo[] }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const total = trips.length;

  const progress = useMotionValue(0);
  const geometry = useMotionValue<Geometry>(initialGeometry);
  const [active, setActive] = useState(0);
  /** Putovanje čiji se snimak stvarno pušta. */
  const [playing, setPlaying] = useState<string | null>(null);
  const backdrop = useRef<HTMLCanvasElement>(null);

  const regionRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const animation = useRef<AnimationPlaybackControls | null>(null);
  /** Kartica ka kojoj vrteška upravo klizi: brzi uzastopni klikovi se broje od nje. */
  const heading = useRef<number | null>(null);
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

  // Povratak sa stranice putovanja: stani na kartici sa koje se otišlo.
  useIsoLayoutEffect(() => {
    const i = trips.findIndex((t) => t.slug === lastTrip());
    if (i > 0) progress.set(i);
  }, [progress, trips]);

  /** Idi na poziciju u krugu (neograničen broj; npr. −1 je poslednje putovanje). */
  const goTo = useCallback(
    (to: number, velocity = 0) => {
      heading.current = null;
      animation.current?.stop();
      if (reduceMotion) {
        progress.set(to);
        return;
      }
      animation.current = animate(progress, to, { ...SPRING, velocity });
    },
    [progress, reduceMotion],
  );

  const move = useCallback(
    (by: number) => {
      const running = animation.current?.state === "running" && heading.current !== null;
      const to = (running ? heading.current! : positionRef.current) + by;
      goTo(to);
      heading.current = to;
    },
    [goTo],
  );

  const open = useCallback(
    (index: number) => {
      openTrip(router, trips[index].slug);
    },
    [router, trips],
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
        move(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        move(-1);
      } else if (e.key === "Enter" && (!target || target === document.body)) {
        e.preventDefault();
        open(mod(positionRef.current, total));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, open, total]);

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

  const unit = () => Math.max(160, (geometry.get().cardWidth || 600) * 0.6);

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
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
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
  const next = trips[mod(active + 1, total)];
  const previous = trips[mod(active - 1, total)];

  return (
    <main data-tab-page="/" className="picker-scene relative isolate flex h-dvh min-h-[600px] flex-col overflow-hidden pb-[calc(var(--safe-bottom)+20px)]">
      <PickerBackdrop trips={trips} active={active} canvas={backdrop} playing={playing === current.id} />
      <TopBar />

      <motion.div
        ref={regionRef}
        data-tab-item
        data-tab-cards={current.slug}
        role="region"
        aria-roledescription="carousel"
        aria-label={sr.home.carouselLabel}
        className="relative mt-3 min-h-0 w-full flex-1 cursor-grab touch-pan-y select-none active:cursor-grabbing"
        onPointerDownCapture={() => {
          dragged.current = false;
        }}
        onPanStart={onPanStart}
        onPan={onPan}
        onPanEnd={onPanEnd}
      >
        {/* Nevidljiva kartica za merenje širine. */}
        <div ref={measureRef} className="invisible absolute w-(--card)" aria-hidden />
        {trips.map((trip, i) => (
          <TripCard
            key={trip.id}
            trip={trip}
            index={i}
            total={total}
            progress={progress}
            geometry={geometry}
            active={i === active}
            onActivate={onActivate}
          >
            {i === active && cardVideo[trip.slug] && (
              <CardVideo slug={trip.slug} {...cardVideo[trip.slug]} canvas={backdrop} onPlaying={(on) => setPlaying(on ? trip.id : null)} />
            )}
          </TripCard>
        ))}
        {total > 1 && (
          <>
            <ArrowButton side="left" label={sr.home.showTrip(previous.title)} onClick={() => move(-1)} />
            <ArrowButton side="right" label={sr.home.showTrip(next.title)} onClick={() => move(1)} />
          </>
        )}
      </motion.div>

      <div data-tab-item className="mx-auto w-full max-w-[380px] shrink-0 pt-5 pb-3">
        <PickerButton
          trip={current}
          price={prices[active]}
          onOpen={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            open(active);
          }}
        />
      </div>
    </main>
  );
}

/** Velika strelica na ivici aktivne kartice. */
function ArrowButton({ side, label, onClick }: { side: "left" | "right"; label: string; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`picker-arrow absolute top-1/2 z-[110] grid size-14 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-elevated text-ink shadow-[0_2px_10px_rgb(0_0_0/0.22)] transition-colors hover:bg-fill-2 ${
        side === "left" ? "left-[calc(50%-var(--card)/2-28px)]" : "right-[calc(50%-var(--card)/2-28px)]"
      }`}
    >
      <Icon className="size-6" />
    </button>
  );
}
