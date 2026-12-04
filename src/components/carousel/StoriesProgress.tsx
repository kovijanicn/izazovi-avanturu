"use client";

import { motion } from "framer-motion";
import { sr } from "@/i18n/sr";

/** Tanke trake napretka kao kod Instagram stories-a (po jedna za svako putovanje, aktivna puna). */
export function StoriesProgress({ total, active }: { total: number; active: number }) {
  return (
    <div
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={active + 1}
      aria-valuetext={sr.home.progressLabel(active + 1, total)}
      className="flex gap-1"
    >
      {Array.from({ length: total }, (_, i) => (
        <div key={i} className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/20">
          <motion.div
            className="h-full origin-left rounded-full bg-white"
            initial={false}
            animate={{ scaleX: i <= active ? 1 : 0, opacity: i === active ? 1 : 0.55 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      ))}
    </div>
  );
}
