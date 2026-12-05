"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { sr } from "@/i18n/sr";
import { CheckIcon, ChecklistIcon, CloseIcon, MapPinIcon } from "@/components/ui/icons";
import type { Step, StepId } from "./steps";

export function stepName(step: Step): string {
  if (step.kind === "prep") return sr.materials.stepPrep;
  if (step.kind === "route") return sr.materials.stepRoute;
  return sr.materials.stepDay(step.day.dayNumber);
}

export function stepSub(step: Step): string {
  if (step.kind === "prep") return sr.materials.stepPrepSub;
  if (step.kind === "route") return sr.materials.stepRouteSub;
  return step.day.title;
}

/**
 * Spisak koraka (leva kolona na desktopu, sheet na telefonu): krug sa brojem ili ✓, naziv i podnaslov.
 * Trenutni korak: pozadina `--fill-2`, krug u akcentu i tekst „Sada gledaš".
 */
export function StepsList({
  steps,
  currentId,
  done,
  onNavigate,
}: {
  steps: Step[];
  currentId: StepId | null;
  done: ReadonlySet<StepId>;
  onNavigate?: () => void;
}) {
  return (
    <ol className="space-y-1">
      {steps.map((s) => {
        const current = s.id === currentId;
        const isDone = done.has(s.id);
        return (
          <li key={s.id}>
            <Link
              href={s.href}
              scroll={false}
              onClick={onNavigate}
              aria-current={current ? "step" : undefined}
              className={`flex min-h-14 items-center gap-3 rounded-[var(--radius-inner)] px-3 py-2 transition-colors ${
                current ? "bg-fill-2" : "hover:bg-fill"
              }`}
            >
              <span
                aria-hidden
                className={`grid size-8 shrink-0 place-items-center rounded-full text-t5 font-semibold tabular-nums ${
                  current ? "bg-accent text-on-accent" : isDone ? "bg-ink text-bg" : "shadow-[inset_0_0_0_1.5px_var(--ink-2)] text-ink-2"
                }`}
              >
                {isDone && !current ? (
                  <CheckIcon className="size-[18px]" />
                ) : s.kind === "day" ? (
                  s.day.dayNumber
                ) : s.kind === "prep" ? (
                  <ChecklistIcon className="size-[18px]" />
                ) : (
                  <MapPinIcon className="size-[18px]" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-t4 font-semibold">
                  {stepName(s)}
                  {isDone && <span className="sr-only">, {sr.materials.stepDone}</span>}
                </span>
                <span className="block truncate text-t5 text-ink-2">{current ? sr.materials.stepCurrent : stepSub(s)}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

/** Svi koraci na telefonu i tabletu: sheet preko celog ekrana, isti spisak kao leva kolona. */
export function StepsSheet({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="steps-sheet-title"
          initial={{ opacity: 0, y: reduce ? 0 : 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduce ? 0 : 24 }}
          transition={{ type: "spring", duration: 0.4, bounce: 0 }}
          className="fixed inset-0 z-50 flex flex-col bg-elevated lg:hidden"
        >
          <div className="flex items-center justify-between gap-4 border-b border-hairline px-4 pt-[calc(var(--safe-top)+12px)] pb-3">
            <h2 id="steps-sheet-title" className="text-t3 font-semibold">
              {sr.materials.stepsLabel}
            </h2>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-fill px-5 text-t4 font-semibold transition-colors hover:bg-fill-2"
            >
              <CloseIcon className="size-5" />
              {sr.materials.stepsClose}
            </button>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-2 pt-2 pb-[calc(var(--safe-bottom)+24px)]">{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
