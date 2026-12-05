"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import type { TripMaterials } from "@/types";
import { sr } from "@/i18n/sr";
import { ChevronLeftIcon, ChevronRightIcon, VideoIcon } from "@/components/ui/icons";
import { formatMinutes } from "@/components/ui/format";
import { DayCard } from "./DayCard";
import type { MaterialsTrip } from "./MaterialsView";

const SPRING = { type: "spring" as const, stiffness: 260, damping: 30 };
const roundBtn =
  "grid size-11 shrink-0 place-items-center rounded-full bg-fill text-ink transition-colors hover:bg-fill-2 disabled:opacity-40";

/**
 * Dani u stories stilu: trake napretka (svaka je dugme), kartica dana sa dubinom,
 * prevlačenje levo/desno (prag 20% ili > 500 px/s), strelice i tastatura ←/→. Pamti poslednji dan.
 */
export function DaysStories({
  materials,
  trip,
  onOpenVideo,
}: {
  materials: TripMaterials;
  trip: MaterialsTrip;
  onOpenVideo: (id: string) => void;
}) {
  const days = materials.days;
  const total = days.length;
  const storageKey = `ia_day_${materials.slug}`;
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const reduce = useReducedMotion();

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(storageKey));
      if (Number.isInteger(saved) && saved > 0 && saved < total) setIndex(saved);
    } catch {
      // privatni režim
    }
  }, [storageKey, total]);

  const go = useCallback(
    (next: number) => {
      if (next < 0 || next >= total) return;
      setDir(next > index ? 1 : -1);
      setIndex(next);
      try {
        localStorage.setItem(storageKey, String(next));
      } catch {
        // privatni režim
      }
    },
    [index, total, storageKey],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  const onDragEnd = (_: PointerEvent, info: PanInfo) => {
    const width = typeof window !== "undefined" ? Math.min(window.innerWidth, 720) : 390;
    if (info.offset.x < -width * 0.2 || info.velocity.x < -500) go(index + 1);
    else if (info.offset.x > width * 0.2 || info.velocity.x > 500) go(index - 1);
  };

  const day = days[index];
  const places = materials.places.filter((p) => p.dayNumber === day.dayNumber);
  const videos = materials.videos.filter((v) => v.dayNumber === day.dayNumber);
  const photo = trip.gallery.length ? trip.gallery[index % trip.gallery.length] : trip.coverImage;
  const behind = Math.min(2, total - 1 - index);

  return (
    <section aria-roledescription="carousel" aria-label={sr.materials.daysLabel}>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label={sr.materials.prevDay} className={roundBtn}>
          <ChevronLeftIcon className="size-5" />
        </button>
        <ol className="flex flex-1 gap-1">
          {days.map((d, i) => (
            <li key={d.id} className="flex-1">
              <button
                type="button"
                onClick={() => go(i)}
                aria-label={sr.materials.goToDay(d.dayNumber)}
                aria-current={i === index ? "step" : undefined}
                className="flex h-11 w-full items-center"
              >
                <span className={`h-0.5 w-full rounded-full ${i <= index ? "bg-ink" : "bg-ink/30"}`} />
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => go(index + 1)}
          disabled={index === total - 1}
          aria-label={sr.materials.nextDay}
          className={roundBtn}
        >
          <ChevronRightIcon className="size-5" />
        </button>
      </div>

      <p className="sr-only" aria-live="polite">
        {sr.materials.dayProgress(day.dayNumber, total)}
      </p>

      {/* Kartice iza: dubina umesto dekoracije (samo ako ima još dana). */}
      <div className="relative mt-8">
        {behind >= 2 && (
          <div aria-hidden className="panel absolute inset-x-0 top-0 h-40 origin-top -translate-y-6 scale-[.88] opacity-35" />
        )}
        {behind >= 1 && (
          <div aria-hidden className="panel absolute inset-x-0 top-0 h-40 origin-top -translate-y-3 scale-[.94] opacity-60" />
        )}

        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.article
            key={day.id}
            custom={dir}
            initial={{ opacity: 0, x: reduce ? 0 : dir * 48 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: reduce ? 0 : dir * -48 }}
            transition={SPRING}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            dragDirectionLock
            onDragEnd={onDragEnd}
            className="panel relative touch-pan-y overflow-hidden"
          >
            <div className="relative h-40 md:h-56">
              <Image src={photo} alt="" fill sizes="(max-width: 767px) 100vw, 720px" className="object-cover" draggable={false} />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,var(--elevated)_100%)]" />
            </div>
            <div className="relative -mt-6 px-6 pb-6 md:px-8 md:pb-8">
              <DayCard day={day} places={places} totalDays={total} headingLevel="h2" />
              {videos.length > 0 && (
                <ul className="mt-6 space-y-2">
                  {videos.map((v) => (
                    <li key={v.id}>
                      <button
                        type="button"
                        onClick={() => onOpenVideo(v.id)}
                        className="flex min-h-12 w-full items-center gap-3 rounded-[var(--radius-inner)] bg-fill px-4 py-3 text-left transition-colors hover:bg-fill-2"
                      >
                        <VideoIcon className="size-6 shrink-0" />
                        <span className="min-w-0 flex-1 text-t5 font-semibold">{v.title}</span>
                        <span className="shrink-0 text-t6 text-ink-2 tabular-nums">{formatMinutes(v.durationSec)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.article>
        </AnimatePresence>
      </div>
      {index === 0 && <p className="mt-4 text-center text-t6 text-ink-2 md:hidden">{sr.materials.swipeHint}</p>}
    </section>
  );
}
