"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useTransform, type MotionValue } from "framer-motion";
import type { Trip } from "@/types";
import { sr } from "@/i18n/sr";
import { cardTransform, type Geometry } from "./coverflow";

type Props = {
  trip: Trip;
  index: number;
  total: number;
  progress: MotionValue<number>;
  geometry: MotionValue<Geometry>;
  active: boolean;
  opening: boolean;
  onActivate: (index: number, e: React.MouseEvent<HTMLAnchorElement>) => void;
};

/**
 * Kartica u coverflow vrtešci. Položaj zavisi od kontinualnog `progress` (indeks aktivne kartice,
 * sa decimalama dok se prevlači), pa se sve transformacije računaju u istom frejmu.
 */
export function TripCard({ trip, index, total, progress, geometry, active, opening, onActivate }: Props) {
  const t = useTransform(() => cardTransform(index - progress.get(), geometry.get()));
  const x = useTransform(t, (v) => v.x);
  const scale = useTransform(t, (v) => v.scale);
  const rotateY = useTransform(t, (v) => v.rotateY);
  const opacity = useTransform(t, (v) => v.opacity);
  const zIndex = useTransform(t, (v) => v.zIndex);
  const dim = useTransform(t, (v) => v.dim * 1.6);
  const visibility = useTransform(t, (v) => (v.opacity < 0.01 ? "hidden" : "visible"));
  const bigTitle = useTransform(t, (v) => v.focus);
  const smallTitle = useTransform(t, (v) => 1 - v.focus);

  return (
    <motion.div
      className="pointer-events-none absolute inset-0 grid place-items-center [perspective:1400px]"
      style={{ zIndex, visibility }}
      role="group"
      aria-roledescription="slide"
      aria-label={sr.home.slideLabel(index + 1, total, trip.title)}
      aria-hidden={!active}
    >
      <motion.div
        className="card-size pointer-events-auto relative will-change-transform"
        style={{ x, scale, rotateY, opacity }}
      >
        <motion.div
          className="size-full"
          animate={{ scale: opening && active ? 1.05 : 1 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
        <Link
          href={`/trip/${trip.slug}`}
          draggable={false}
          tabIndex={active ? 0 : -1}
          aria-label={active ? sr.home.openTrip(trip.title) : sr.home.showTrip(trip.title)}
          onClick={(e) => onActivate(index, e)}
          className="group relative block size-full rounded-[var(--radius-card)] outline-offset-4 [filter:drop-shadow(0_24px_40px_rgb(0_0_0/0.45))] select-none"
        >
          <div className="card-notch absolute inset-0 overflow-hidden rounded-[var(--radius-card)] bg-white/5">
            <Image
              src={trip.coverImage}
              alt={sr.trip.coverAlt(trip.title, trip.region)}
              fill
              draggable={false}
              priority={index === 0}
              sizes="(max-width: 767px) 80vw, 400px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_38%,rgb(0_0_0/0.35)_62%,rgb(0_0_0/0.72)_100%)]" />
            <div className="absolute inset-0 rounded-[var(--radius-card)] ring-1 ring-inset ring-white/12" />

            <div className="absolute inset-x-0 bottom-0 p-5 md:p-6">
              <div className="grid">
                <motion.div style={{ opacity: bigTitle }} className="col-start-1 row-start-1 self-end">
                  <h2 className="text-[32px] leading-[1.05] font-semibold title-tight text-white md:text-[40px]">
                    {trip.title}
                  </h2>
                  <p className="mt-1.5 text-[13px] text-white/70">{trip.region}</p>
                </motion.div>
                <motion.div style={{ opacity: smallTitle }} aria-hidden className="col-start-1 row-start-1 self-end">
                  <p className="text-[20px] leading-tight font-semibold title-tight text-white">{trip.title}</p>
                  <p className="mt-1 text-[13px] text-white/70">{trip.region}</p>
                </motion.div>
              </div>
            </div>
            <motion.div aria-hidden style={{ opacity: dim }} className="pointer-events-none absolute inset-0 bg-black" />
          </div>

          {/* Brojač u isečku (van maskiranog sloja). */}
          <span className="absolute top-0 right-0 flex h-[34px] w-[64px] items-center justify-center pl-0.5 text-[12px] font-medium tabular-nums text-white/80">
            {sr.home.counter(index + 1, total)}
          </span>
        </Link>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
