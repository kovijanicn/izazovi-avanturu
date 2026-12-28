"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useTransform, type MotionValue } from "framer-motion";
import type { Trip } from "@/types";
import { sr } from "@/i18n/sr";
import { cardTransform, wrapDelta, type Geometry } from "./coverflow";

type Props = {
  trip: Trip;
  index: number;
  total: number;
  progress: MotionValue<number>;
  geometry: MotionValue<Geometry>;
  active: boolean;
  onActivate: (index: number, e: React.MouseEvent<HTMLAnchorElement>) => void;
  /** Snimak aktivne kartice. */
  children?: React.ReactNode;
};

/**
 * Kartica u kružnoj vrtešci na računaru. Položaj zavisi od kontinualnog `progress` (pozicija u krugu,
 * sa decimalama dok se prevlači), pa se sve transformacije računaju u istom frejmu.
 * Bočne kartice stoje iza aktivne i nemaju tekst: vidi im se samo ivica.
 */
export function TripCard({ trip, index, total, progress, geometry, active, onActivate, children }: Props) {
  const t = useTransform(() => cardTransform(wrapDelta(index - progress.get(), total), geometry.get(), total));
  const x = useTransform(t, (v) => v.x);
  const scale = useTransform(t, (v) => v.scale);
  const rotateY = useTransform(t, (v) => v.rotateY);
  const opacity = useTransform(t, (v) => v.opacity);
  const zIndex = useTransform(t, (v) => v.zIndex);
  const dim = useTransform(t, (v) => v.dim * 1.6);
  const visibility = useTransform(t, (v) => (v.opacity < 0.01 ? "hidden" : "visible"));
  const text = useTransform(t, (v) => v.focus);

  return (
    <motion.div
      className="pointer-events-none absolute inset-0 flex justify-center [perspective:1800px]"
      style={{ zIndex, visibility }}
      role="group"
      aria-roledescription="slide"
      aria-label={sr.home.slideLabel(index + 1, total, trip.title)}
      aria-hidden={!active}
    >
      <motion.div className="pointer-events-auto h-full w-(--card) will-change-transform" style={{ x, scale, rotateY, opacity }}>
        <Link
          href={`/trip/${trip.slug}`}
          draggable={false}
          tabIndex={active ? 0 : -1}
          aria-label={active ? sr.home.openTrip(trip.title) : sr.home.showTrip(trip.title)}
          onClick={(e) => onActivate(index, e)}
          className="relative block size-full rounded-[var(--radius-panel)] text-on-photo outline-offset-4 select-none"
        >
          <div data-trip-card={trip.slug} className="absolute inset-0 overflow-hidden rounded-[var(--radius-panel)] bg-fill shadow-[0_12px_40px_rgb(0_0_0/0.28)]">
            <Image
              src={trip.coverImage}
              alt={sr.trip.coverAlt(trip.title, trip.region)}
              fill
              draggable={false}
              priority={index === 0}
              sizes="(max-width: 767px) 1px, 1000px"
              className="object-cover"
            />
            {children}
            <motion.div
              style={{ opacity: text }}
              className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgb(0_0_0/0.8))] px-10 pt-40 pb-9"
            >
              <h2 data-trip-title className="w-fit text-d1 leading-[1.02] font-semibold tracking-[-0.025em]">
                {trip.title}
              </h2>
              <p className="mt-2 text-d3">{trip.region}</p>
              <p className="mt-1 text-t4">{trip.dateLabel.replace(" · ", ", ")}</p>
            </motion.div>
            {/* Bočne kartice se stapaju sa scenom (crna u tamnoj, svetla u svetloj temi). */}
            <motion.div aria-hidden style={{ opacity: dim }} className="pointer-events-none absolute inset-0 bg-bg" />
          </div>
        </Link>
      </motion.div>
    </motion.div>
  );
}
