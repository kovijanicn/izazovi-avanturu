"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { TripStat } from "@/types";
import { sr } from "@/i18n/sr";
import { StatIcon } from "@/components/ui/icons";

/** Red staklenih pill-ova ispod vrteške (plutajuće kontrole); crossfade pri promeni aktivnog putovanja. */
export function StatPills({ stats, id, className = "" }: { stats: TripStat[]; id: string; className?: string }) {
  return (
    <div className={`grid ${className}`}>
      <AnimatePresence initial={false}>
        <motion.ul
          key={id}
          aria-label={sr.home.statsLabel}
          className="no-scrollbar col-start-1 row-start-1 flex max-w-full gap-2 overflow-x-auto px-4 py-1 md:px-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.35, delay: 0.08 } }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          {stats.map((s, i) => (
            <li
              key={`${s.icon}-${i}`}
              aria-label={`${s.label}: ${s.value}`}
              className="glass flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-t5 tabular-nums text-ink first:ms-auto last:me-auto md:first:ms-0"
            >
              <StatIcon icon={s.icon} className="size-[18px]" />
              <span>{s.value}</span>
            </li>
          ))}
        </motion.ul>
      </AnimatePresence>
    </div>
  );
}
