"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from "framer-motion";
import type { CheckoutResponse, MeResponse } from "@/types";
import { sr } from "@/i18n/sr";
import { CheckIcon, CloseIcon, LockIcon } from "@/components/ui/icons";
import { LoginForm } from "./LoginForm";
import type { CheckoutTrip, PriceInfo } from "./types";

type Step =
  | { name: "loading" }
  | { name: "login" }
  | { name: "review"; email: string }
  | { name: "owned" }
  | { name: "redirecting" };

type Props = {
  open: boolean;
  onClose: () => void;
  trip: CheckoutTrip;
  price: PriceInfo;
};

function useIsDesktop() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return desktop;
}

/**
 * Checkout: bottom-sheet na mobilnom, centrirani modal na desktopu.
 * Korak 1: prijava (preskače se ako je korisnik već prijavljen). Korak 2: pregled + „Plati".
 */
export function CheckoutSheet({ open, onClose, trip, price }: Props) {
  const desktop = useIsDesktop();
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState<Step>({ name: "loading" });
  const [error, setError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const returnFocus = useRef<HTMLElement | null>(null);

  const loadMe = useCallback(async () => {
    setStep({ name: "loading" });
    setError(null);
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const me = (await res.json()) as MeResponse;
      if (!me.user) return setStep({ name: "login" });
      const owned = me.purchases.some((p) => p.tripId === trip.id && p.status === "paid");
      setStep(owned ? { name: "owned" } : { name: "review", email: me.user.email });
    } catch {
      setStep({ name: "login" });
      setError(sr.checkout.error);
    }
  }, [trip.id]);

  useEffect(() => {
    if (open) void loadMe();
  }, [open, loadMe]);

  // Fokus, Esc i zaključavanje skrola dok je otvoren.
  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && panelRef.current) {
        const items = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (items.length === 0) return;
        const first = items[0];
        const lastItem = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          lastItem.focus();
        } else if (!e.shiftKey && document.activeElement === lastItem) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => panelRef.current?.focus(), 50);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      html.style.overflow = prevOverflow;
      returnFocus.current?.focus?.();
    };
  }, [open, onClose]);

  async function pay() {
    setError(null);
    setStep({ name: "redirecting" });
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: trip.slug }),
      });
      if (res.status === 401) return setStep({ name: "login" });
      if (res.status === 409) return setStep({ name: "owned" });
      if (!res.ok) throw new Error(String(res.status));
      const { checkoutUrl } = (await res.json()) as CheckoutResponse;
      window.location.href = checkoutUrl;
    } catch {
      setError(sr.checkout.error);
      void loadMe();
    }
  }

  const onDragEnd = (_: PointerEvent, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 500) onClose();
  };

  const panelMotion = desktop
    ? {
        initial: { opacity: 0, scale: reduceMotion ? 1 : 0.96, y: reduceMotion ? 0 : 12 },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: { opacity: 0, scale: reduceMotion ? 1 : 0.97, y: 0 },
        transition: { type: "spring" as const, stiffness: 320, damping: 32 },
      }
    : {
        initial: { y: "100%" },
        animate: { y: 0 },
        exit: { y: "100%" },
        transition: { type: "spring" as const, stiffness: 260, damping: 30 },
      };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[300] flex items-end justify-center md:items-center md:p-6">
          <motion.div
            aria-hidden
            className="absolute inset-0 bg-black/55 backdrop-blur-[6px]"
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
            aria-label={sr.checkout.dialogLabel}
            tabIndex={-1}
            {...panelMotion}
            drag={desktop ? false : "y"}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={onDragEnd}
            className="glass-strong relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[var(--radius-sheet)] border-b-0 bg-[#141418]/75 px-5 pt-3 pb-[calc(var(--safe-bottom)+24px)] shadow-[0_-20px_60px_rgb(0_0_0/0.5)] focus:outline-none md:max-w-[440px] md:rounded-[var(--radius-sheet)] md:border-b md:px-7 md:pt-7 md:pb-7"
          >
            <div
              aria-hidden
              onPointerDown={(e) => dragControls.start(e)}
              className="-mx-5 -mt-3 mb-2 flex h-7 touch-none items-center justify-center md:hidden"
            >
              <span className="h-1 w-10 rounded-full bg-white/25" />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={sr.checkout.close}
              className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white md:top-4 md:right-4"
            >
              <CloseIcon className="size-5" />
            </button>

            {/* Putovanje */}
            <div className="mb-6 flex items-center gap-3 pr-10">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-[14px] bg-white/5">
                <Image src={trip.coverImage} alt="" fill sizes="56px" className="object-cover" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[16px] font-semibold title-tight">{trip.title}</p>
                <p className="truncate text-[13px] text-white/60">{trip.region}</p>
              </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step.name}
                initial={{ opacity: 0, x: reduceMotion ? 0 : 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: reduceMotion ? 0 : -16 }}
                transition={{ duration: 0.2 }}
              >
                {step.name === "loading" && (
                  <div className="flex h-40 items-center justify-center text-[14px] text-white/60" role="status">
                    <span className="mr-3 size-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                    {sr.checkout.loading}
                  </div>
                )}

                {step.name === "login" && (
                  <>
                    {error && (
                      <p role="alert" className="mb-4 text-[13px] text-[#ff9a8a]">
                        {error}
                      </p>
                    )}
                    <LoginForm next={`/checkout/${trip.slug}`} onSignedIn={loadMe} />
                  </>
                )}

                {(step.name === "review" || step.name === "redirecting") && (
                  <div>
                    <h2 className="text-[22px] font-semibold title-tight">{sr.checkout.reviewTitle}</h2>
                    {step.name === "review" && (
                      <p className="mt-1 text-[13px] text-white/60">{sr.checkout.signedInAs(step.email)}</p>
                    )}
                    <div className="mt-5 flex items-end justify-between rounded-[18px] bg-white/[0.06] px-4 py-4">
                      <span className="text-[14px] text-white/70">{sr.checkout.total}</span>
                      <span className="flex items-baseline gap-2 tabular-nums">
                        {price.original && (
                          <s className="text-[14px] text-white/45" aria-label={sr.trip.oldPrice}>
                            {price.original}
                          </s>
                        )}
                        <span className="text-[24px] font-semibold title-tight">{price.current}</span>
                      </span>
                    </div>
                    {error && (
                      <p role="alert" className="mt-3 text-[13px] text-[#ff9a8a]">
                        {error}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={pay}
                      disabled={step.name === "redirecting"}
                      className="mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-[var(--radius-button)] bg-accent text-[16px] font-semibold text-black transition-colors hover:bg-accent-hover active:bg-accent-pressed disabled:opacity-70"
                    >
                      {step.name === "redirecting" ? (
                        <>
                          <span className="size-4 animate-spin rounded-full border-2 border-black/25 border-t-black" />
                          {sr.checkout.paying}
                        </>
                      ) : (
                        <>
                          <LockIcon className="size-[18px]" />
                          {sr.checkout.pay} {price.current}
                        </>
                      )}
                    </button>
                    <p className="mt-3 text-center text-[12px] text-white/45">{sr.checkout.secure}</p>
                  </div>
                )}

                {step.name === "owned" && (
                  <div className="text-center">
                    <div className="mx-auto grid size-14 place-items-center rounded-full bg-success/15 text-success">
                      <CheckIcon className="size-7" />
                    </div>
                    <p className="mt-4 text-[17px] font-semibold">{sr.checkout.alreadyOwned}</p>
                    <Link
                      href="/account"
                      className="mt-5 flex h-12 w-full items-center justify-center rounded-[var(--radius-button)] bg-white/10 text-[15px] font-medium transition-colors hover:bg-white/15"
                    >
                      {sr.checkout.openMyTrips}
                    </Link>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
