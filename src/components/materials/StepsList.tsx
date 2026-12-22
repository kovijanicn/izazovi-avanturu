"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { sr } from "@/i18n/sr";
import { Blaze } from "@/components/ui/Blaze";
import { ChecklistIcon, CloseIcon, DownloadIcon, MapPinIcon } from "@/components/ui/icons";
import type { Step, StepId } from "./steps";

export function stepName(step: Step): string {
  if (step.kind === "prep") return sr.materials.stepPrep;
  if (step.kind === "route") return sr.materials.stepRoute;
  if (step.kind === "module") return step.module.label;
  if (step.kind === "downloads") return sr.materials.stepDownloads;
  return sr.materials.stepDay(step.day.dayNumber);
}

export function stepSub(step: Step, downloadsCount = 0): string {
  if (step.kind === "prep") return sr.materials.stepPrepSub;
  if (step.kind === "route") return sr.materials.stepRouteSub;
  if (step.kind === "module") return step.module.title;
  if (step.kind === "downloads") return sr.materials.stepDownloadsSub(downloadsCount);
  return step.day.title;
}

function StepCircle({ step, current, isDone }: { step: Step; current: boolean; isDone: boolean }) {
  let inner: React.ReactNode;
  if (isDone && !current) return <Blaze className="size-8 shrink-0" />;
  if (step.kind === "day") inner = step.day.dayNumber;
  else if (step.kind === "module") inner = step.module.dayNumber ?? step.module.number;
  else if (step.kind === "prep") inner = <ChecklistIcon className="size-[18px]" />;
  else if (step.kind === "downloads") inner = <DownloadIcon className="size-[18px]" />;
  else inner = <MapPinIcon className="size-[18px]" />;
  return (
    <span
      aria-hidden
      className={`grid size-8 shrink-0 place-items-center rounded-full text-t5 font-semibold tabular-nums ${
        current ? "bg-ink text-bg" : "shadow-[inset_0_0_0_1.5px_var(--ink-2)] text-ink-2"
      }`}
    >
      {inner}
    </span>
  );
}

function StepRow({
  step,
  current,
  isDone,
  sub,
  onNavigate,
}: {
  step: Step;
  current: boolean;
  isDone: boolean;
  sub: string;
  onNavigate?: () => void;
}) {
  return (
    <li>
      <Link
        href={step.href}
        scroll={false}
        onClick={onNavigate}
        aria-current={current ? "step" : undefined}
        className={`flex min-h-14 items-center gap-3 rounded-[var(--radius-inner)] px-3 py-2 transition-colors ${
          current ? "bg-fill-2" : "hover:bg-fill"
        }`}
      >
        <StepCircle step={step} current={current} isDone={isDone} />
        <span className="min-w-0 flex-1">
          <span className="block text-t4 font-semibold">
            {stepName(step)}
            {isDone && <span className="sr-only">, {sr.materials.stepDone}</span>}
          </span>
          <span className="block truncate text-t5 text-ink-2">{current ? sr.materials.stepCurrent : sub}</span>
        </span>
      </Link>
    </li>
  );
}

function GroupTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="px-3 pt-6 pb-2 text-t5 font-semibold text-ink-2 first:pt-2">{children}</h3>;
}

/**
 * Spisak koraka (leva kolona na desktopu, sheet na telefonu): krug sa brojem ili markacija (pređeno), naziv i podnaslov.
 * Trenutni korak: pozadina `--fill-2`, puni krug i tekst „Sada gledaš".
 * Putovanje sa modulima: grupe „Pripreme" i „Ruta dan po dan", siva stavka „Dani 3–8 · uskoro"
 * (nije link) i „Preuzimanja" na dnu.
 */
export function StepsList({
  steps,
  currentId,
  done,
  onNavigate,
  comingSoon = null,
  downloadsCount = 0,
}: {
  steps: Step[];
  currentId: StepId | null;
  done: ReadonlySet<StepId>;
  onNavigate?: () => void;
  comingSoon?: string | null;
  downloadsCount?: number;
}) {
  const row = (s: Step) => (
    <StepRow key={s.id} step={s} current={s.id === currentId} isDone={done.has(s.id)} sub={stepSub(s, downloadsCount)} onNavigate={onNavigate} />
  );
  const modules = steps.filter((s): s is Extract<Step, { kind: "module" }> => s.kind === "module");
  if (modules.length === 0) return <ol className="space-y-1">{steps.map(row)}</ol>;

  const prep = modules.filter((s) => s.module.group === "prep");
  const route = modules.filter((s) => s.module.group === "route");
  const rest = steps.filter((s) => s.kind !== "module");
  return (
    <div>
      {prep.length > 0 && (
        <section>
          <GroupTitle>{sr.materials.groupPrep}</GroupTitle>
          <ol className="space-y-1">{prep.map(row)}</ol>
        </section>
      )}
      {(route.length > 0 || comingSoon) && (
        <section>
          <GroupTitle>{sr.materials.groupRoute}</GroupTitle>
          <ol className="space-y-1">
            {route.map(row)}
            {comingSoon && (
              <li className="flex min-h-14 items-center gap-3 rounded-[var(--radius-inner)] px-3 py-2 text-ink-2">
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full shadow-[inset_0_0_0_1.5px_var(--hairline)]">
                  …
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-t4 font-semibold">{sr.materials.comingSoonItem(comingSoon)}</span>
                  <span className="block truncate text-t5">{sr.materials.comingSoonSub}</span>
                </span>
              </li>
            )}
          </ol>
        </section>
      )}
      {rest.length > 0 && <ol className="mt-4 space-y-1 border-t border-hairline pt-4">{rest.map(row)}</ol>}
    </div>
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
              className="inline-flex h-12 items-center gap-2 rounded-[var(--radius-control)] bg-fill px-5 text-t4 font-semibold transition-colors hover:bg-fill-2"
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
