"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from "framer-motion";
import { CloseIcon } from "@/components/ui/icons";

/** Bottom sheet (telefon) / centrirani modal (desktop): `--elevated`, radius 28, ručica, Esc i prevlačenje zatvaraju. */
export function Sheet({
  open,
  onClose,
  title,
  closeLabel,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  children: React.ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const dragControls = useDragControls();
  const panelRef = useRef<HTMLDivElement>(null);
  const [desktop, setDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.setTimeout(() => panelRef.current?.focus(), 0);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [open, onClose]);

  const onDragEnd = (_: PointerEvent, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 500) onClose();
  };

  const motionProps = desktop
    ? {
        initial: { opacity: 0, scale: reduceMotion ? 1 : 0.96 },
        animate: { opacity: 1, scale: 1 },
        exit: { opacity: 0, scale: reduceMotion ? 1 : 0.97 },
        transition: { type: "spring" as const, stiffness: 320, damping: 32 },
      }
    : { initial: { y: "100%" }, animate: { y: 0 }, exit: { y: "100%" }, transition: { type: "spring" as const, stiffness: 260, damping: 30 } };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[300] flex items-end justify-center md:items-center md:p-6">
          <motion.div
            aria-hidden
            className="absolute inset-0 bg-black/55"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            {...motionProps}
            drag={desktop ? false : "y"}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={onDragEnd}
            className="relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-[var(--radius-panel)] bg-elevated px-6 pt-2 pb-[calc(var(--safe-bottom)+24px)] shadow-[inset_0_1px_0_var(--hairline)] focus:outline-none md:max-w-[560px] md:rounded-[var(--radius-panel)] md:p-8"
          >
            <div
              aria-hidden
              onPointerDown={(e) => dragControls.start(e)}
              className="-mx-6 -mt-2 flex h-6 touch-none items-center justify-center md:hidden"
            >
              <span className="h-1 w-9 rounded-full bg-fill-2" />
            </div>
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-t3 font-semibold">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={closeLabel}
                className="-mr-2 grid size-11 shrink-0 place-items-center rounded-[var(--radius-control)] bg-fill text-ink transition-colors hover:bg-fill-2"
              >
                <CloseIcon className="size-5" />
              </button>
            </div>
            <div className="mt-4">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
