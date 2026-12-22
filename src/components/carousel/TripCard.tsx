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
  opening: boolean;
  onActivate: (index: number, e: React.MouseEvent<HTMLAnchorElement>) => void;
};

/**
 * Kartica u coverflow vrtešci. Položaj zavisi od kontinualnog `progress` (pozicija u krugu,
 * sa decimalama dok se prevlači), pa se sve transformacije računaju u istom frejmu.
 * Fotografija i tekst na njoj su „tamni" u obe teme; menja se samo scena oko kartice.
 */
export function TripCard({ trip, index, total, progress, geometry, active, opening, onActivate }: Props) {
  const t = useTransform(() => cardTransform(wrapDelta(index - progress.get(), total), geometry.get(), total));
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
            className="group relative block size-full rounded-[var(--radius-panel)] outline-offset-4 [filter:drop-shadow(var(--shadow-card))] select-none"
          >
            <div className={`${active ? "card-notch" : ""} absolute inset-0 overflow-hidden rounded-[var(--radius-panel)] bg-fill`}>
              <Image
                src={trip.coverImage}
                alt={sr.trip.coverAlt(trip.title, trip.region)}
                fill
                draggable={false}
                fetchPriority={index === 0 ? "high" : "auto"}
                sizes="(max-width: 767px) 80vw, 400px"
                className="object-cover"
              />
              {/* Tamni sloj ispod teksta (isti u obe teme). */}
              <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,var(--color-photo-shade)_100%)]" />

              <div className="absolute inset-x-0 bottom-0 p-6">
                <div className="grid">
                  <motion.div style={{ opacity: bigTitle }} className="col-start-1 row-start-1 self-end">
                    <h2 className="font-display text-[60px] leading-[0.88] font-extrabold text-on-photo">{trip.title}</h2>
                    <p className="mt-2 text-t5 text-on-photo">{trip.region}</p>
                  </motion.div>
                  <motion.div style={{ opacity: smallTitle }} aria-hidden className="col-start-1 row-start-1 self-end">
                    <p className="font-display text-[44px] leading-[0.9] font-extrabold text-on-photo">{trip.title}</p>
                  </motion.div>
                </div>
              </div>
              {/* Bočne kartice se stapaju sa scenom (crna u tamnoj, svetla u svetloj temi). */}
              <motion.div aria-hidden style={{ opacity: dim }} className="pointer-events-none absolute inset-0 bg-bg" />
            </div>

            {/* Brojač u isečku (van maskiranog sloja, stoji na sceni pa prati temu). */}
            <motion.span
              style={{ opacity: bigTitle }}
              className="absolute top-0 right-0 flex h-10 w-[72px] items-center justify-center text-t5 font-semibold tabular-nums text-ink"
            >
              {sr.home.counter(index + 1, total)}
            </motion.span>
          </Link>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
