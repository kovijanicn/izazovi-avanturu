"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { TripStat } from "@/types";
import { sr } from "@/i18n/sr";
import { StatIcon } from "@/components/ui/icons";

/** Red staklenih pill-ova ispod vrteške; crossfade pri promeni aktivnog putovanja. */
export function StatPills({ stats, id }: { stats: TripStat[]; id: string }) {
  return (
    <div className="grid">
      <AnimatePresence initial={false}>
        <motion.ul
          key={id}
          aria-label={sr.home.statsLabel}
          className="no-scrollbar col-start-1 row-start-1 flex max-w-full gap-2 overflow-x-auto px-5 py-1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.35, delay: 0.08 } }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          {stats.map((s, i) => (
            <li
              key={`${s.icon}-${i}`}
              aria-label={`${s.label}: ${s.value}`}
              className="glass flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium tabular-nums text-white/90 first:ms-auto last:me-auto"
            >
              <StatIcon icon={s.icon} className="size-[15px] text-white/75" />
              <span>{s.value}</span>
            </li>
          ))}
        </motion.ul>
      </AnimatePresence>
    </div>
  );
}
