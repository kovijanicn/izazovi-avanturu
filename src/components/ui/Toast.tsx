"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { sr } from "@/i18n/sr";
import { AlertIcon, CheckIcon, CloseIcon } from "@/components/ui/icons";

export type ToastInput = { title: string; text?: string; kind?: "success" | "error"; durationMs?: number };
type ToastItem = ToastInput & { id: number };

const ToastContext = createContext<{ show: (t: ToastInput) => void; dismiss: (id: number) => void } | null>(null);

/** Toast: kratka potvrda (jak veo, ikonica u prstenu), bez konfeta. Najviše jedan na ekranu. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    setItems((list) => list.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const show = useCallback(
    (t: ToastInput) => {
      const id = nextId.current++;
      setItems([{ ...t, id }]);
      timers.current.set(
        id,
        window.setTimeout(() => dismiss(id), t.durationMs ?? 6000),
      );
    },
    [dismiss],
  );

  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-label={sr.toast.region}
        className="pointer-events-none fixed inset-x-4 top-[calc(var(--safe-top)+8px)] z-[400] mx-auto max-w-[440px]"
      >
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              role={t.kind === "error" ? "alert" : "status"}
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ type: "spring", stiffness: 260, damping: 30 }}
              className="bar shadow-[inset_0_0_0_1px_var(--hairline)] pointer-events-auto flex items-center gap-4 rounded-[var(--radius-panel)] py-3 pr-2 pl-4"
            >
              <span
                className={`grid size-10 shrink-0 place-items-center rounded-[var(--radius-control)] shadow-[inset_0_0_0_1.5px_currentColor] ${
                  t.kind === "error" ? "text-danger" : "text-ink"
                }`}
              >
                {t.kind === "error" ? <AlertIcon className="size-5" /> : <CheckIcon className="size-5" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-t5 font-semibold">{t.title}</p>
                {t.text && <p className="text-t6 text-ink-2">{t.text}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label={sr.toast.dismiss}
                className="grid size-11 shrink-0 place-items-center rounded-[var(--radius-control)] text-ink-2 transition-colors hover:bg-fill hover:text-ink"
              >
                <CloseIcon className="size-5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

/** `const toast = useToast(); toast.show({ title: "Sačuvano" })`. */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast mora biti unutar <ToastProvider>");
  return ctx;
}
