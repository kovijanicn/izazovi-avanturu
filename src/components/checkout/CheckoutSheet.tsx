"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from "framer-motion";
import type { CheckoutResponse, MeResponse } from "@/types";
import { sr } from "@/i18n/sr";
import { CheckIcon, CloseIcon, LockIcon } from "@/components/ui/icons";
import { btnLarge, btnPrimary, btnSecondary } from "@/components/ui/button";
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
  const [demo, setDemo] = useState(false);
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
      setDemo(me.demo);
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
            aria-labelledby="checkout-title"
            tabIndex={-1}
            {...panelMotion}
            drag={desktop ? false : "y"}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={onDragEnd}
            className="relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-[var(--radius-panel)] bg-elevated px-6 pt-2 pb-[calc(var(--safe-bottom)+24px)] shadow-[inset_0_1px_0_var(--hairline)] focus:outline-none md:max-w-[440px] md:rounded-[var(--radius-panel)] md:p-8"
          >
            <div
              aria-hidden
              onPointerDown={(e) => dragControls.start(e)}
              className="-mx-6 -mt-2 flex h-6 touch-none items-center justify-center md:hidden"
            >
              <span className="h-1 w-9 rounded-full bg-fill-2" />
            </div>

            <div className="flex items-center justify-between gap-4">
              <h2 id="checkout-title" className="text-t3 font-semibold">
                {sr.checkout.title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={sr.checkout.close}
                className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full bg-fill text-ink transition-colors hover:bg-fill-2"
              >
                <CloseIcon className="size-5" />
              </button>
            </div>

            {/* Putovanje */}
            <div className="mt-6 flex items-center gap-4">
              <div className="relative size-18 shrink-0 overflow-hidden rounded-[var(--radius-inner)] bg-fill">
                <Image src={trip.coverImage} alt="" fill sizes="72px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-t4 font-semibold">{trip.title}</p>
                <p className="truncate text-t5 text-ink-2">
                  {trip.region} · {sr.checkout.digitalAccess}
                </p>
              </div>
              <div className="text-right tabular-nums">
                <p className="text-t4 font-semibold">{price.current}</p>
                {price.original && (
                  <s className="text-t6 text-ink-2">
                    <span className="sr-only">{sr.trip.oldPrice}: </span>
                    {price.original}
                  </s>
                )}
              </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step.name}
                className="mt-6 border-t border-hairline pt-6"
                initial={{ opacity: 0, x: reduceMotion ? 0 : 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: reduceMotion ? 0 : -16 }}
                transition={{ duration: 0.2 }}
              >
                {step.name === "loading" && (
                  <div className="space-y-4" role="status" aria-label={sr.checkout.loading}>
                    <div className="h-14 rounded-[var(--radius-inner)] bg-fill" />
                    <div className="h-14 rounded-full bg-fill" />
                  </div>
                )}

                {step.name === "login" && (
                  <>
                    {error && (
                      <p role="alert" className="mb-4 text-t5 text-danger">
                        {error}
                      </p>
                    )}
                    <LoginForm next={`/checkout/${trip.slug}`} onSignedIn={loadMe} compact />
                  </>
                )}

                {(step.name === "review" || step.name === "redirecting") && (
                  <div>
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-t4 text-ink-2">{sr.checkout.total}</span>
                      <span className="text-t3 font-semibold tabular-nums">{price.current}</span>
                    </div>
                    {step.name === "review" && (
                      <p className="mt-2 text-t5 text-ink-2">{sr.checkout.signedInAs(step.email)}</p>
                    )}
                    {error && (
                      <p role="alert" className="mt-4 text-t5 text-danger">
                        {error}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={pay}
                      disabled={step.name === "redirecting"}
                      className={`${btnPrimary} ${btnLarge} mt-6`}
                    >
                      {step.name === "redirecting" ? sr.checkout.paying : sr.checkout.pay(price.current)}
                    </button>
                    <p className="mt-4 flex items-center justify-center gap-2 text-center text-t6 text-ink-2">
                      <LockIcon className="size-4 shrink-0" />
                      {demo ? sr.demo.payNote : sr.checkout.secure}
                    </p>
                  </div>
                )}

                {step.name === "owned" && (
                  <div className="text-center">
                    <div className="mx-auto grid size-14 place-items-center rounded-full text-ink shadow-[inset_0_0_0_1.5px_var(--ink)]">
                      <CheckIcon className="size-7" />
                    </div>
                    <p className="mt-4 text-t4 font-semibold">{sr.checkout.alreadyOwned}</p>
                    <Link href="/account" className={`${btnSecondary} ${btnLarge} mt-6`}>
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
