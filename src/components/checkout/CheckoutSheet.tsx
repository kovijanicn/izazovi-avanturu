"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from "framer-motion";
import type { ApiError, CheckoutResponse, MeResponse } from "@/types";
import { sr } from "@/i18n/sr";
import { CheckIcon, CloseIcon, LockIcon } from "@/components/ui/icons";
import { btnLarge, btnPrimary, btnSecondary } from "@/components/ui/button";
import { track } from "@/components/analytics/track";
import { formatPrice } from "@/lib/pricing";
import { DiscountField, type DiscountState } from "./DiscountField";
import type { CheckoutTrip, PriceInfo } from "./types";

type Step =
  | { name: "loading" }
  | { name: "form"; email: string | null } // email = prijavljen korisnik; null = gost (polje za email)
  | { name: "owned"; guest: boolean }
  | { name: "redirecting"; email: string | null };

type Props = {
  open: boolean;
  onClose: () => void;
  trip: CheckoutTrip;
  price: PriceInfo;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Kod za popust iz linka (`?code=PRVIH100`), čita se kad se sheet otvori. */
function codeFromUrl(): string | null {
  const v = new URLSearchParams(window.location.search).get("code");
  return v && /^[A-Za-z0-9_-]{2,40}$/.test(v) ? v.toUpperCase() : null;
}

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
 * Kupovina samo sa emailom: gost upiše email i ide na plaćanje (nalog se pravi tiho, pristup stiže mejlom).
 * Prijavljen korisnik vidi samo „Prijavljen si kao…" i dugme.
 */
export function CheckoutSheet({ open, onClose, trip, price }: Props) {
  const desktop = useIsDesktop();
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState<Step>({ name: "loading" });
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [demo, setDemo] = useState(false);
  const [discount, setDiscount] = useState<DiscountState>(null);
  const [initialCode, setInitialCode] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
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
      if (!me.user) return setStep({ name: "form", email: null });
      const owned = me.purchases.some((p) => p.tripId === trip.id && p.status === "paid");
      setStep(owned ? { name: "owned", guest: false } : { name: "form", email: me.user.email });
    } catch {
      // Bez /api/me i dalje može kao gost: server proverava sve.
      setStep({ name: "form", email: null });
    }
  }, [trip.id]);

  useEffect(() => {
    if (!open) return;
    setInitialCode(codeFromUrl());
    void loadMe();
  }, [open, loadMe]);

  const total =
    discount && discount.quote.discount ? formatPrice(discount.quote.totalCents, discount.quote.price.currency) : price.current;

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

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (step.name !== "form") return;
    const signedIn = step.email;
    const address = email.trim();
    if (!signedIn && !EMAIL_RE.test(address)) {
      setEmailError(sr.checkout.invalidEmail);
      emailRef.current?.focus();
      return;
    }
    setError(null);
    setEmailError(null);
    setStep({ name: "redirecting", email: signedIn });
    track("checkout_start", { trip: trip.slug, guest: !signedIn });
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: trip.slug,
          ...(signedIn ? {} : { email: address }),
          ...(discount ? { code: discount.code } : {}),
        }),
      });
      if (res.status === 409) return setStep({ name: "owned", guest: !signedIn });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as ApiError | null;
        setStep({ name: "form", email: signedIn });
        if (body?.error === "invalid_code") {
          setDiscount(null);
          setError(sr.checkout.discountStatus.invalid);
        } else if (body?.error === "invalid_email") {
          setEmailError(sr.checkout.invalidEmail);
          window.setTimeout(() => emailRef.current?.focus(), 0);
        } else if (body?.error === "unauthorized") {
          // Sesija je istekla u međuvremenu: nastavi kao gost.
          setStep({ name: "form", email: null });
        } else {
          setError(body?.error === "rate_limited" ? sr.checkout.rateLimited : sr.checkout.error);
        }
        return;
      }
      const { checkoutUrl } = (await res.json()) as CheckoutResponse;
      window.location.href = checkoutUrl;
    } catch {
      setStep({ name: "form", email: signedIn });
      setError(sr.checkout.error);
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
                className="-mr-2 grid size-11 shrink-0 place-items-center rounded-[var(--radius-control)] bg-fill text-ink transition-colors hover:bg-fill-2"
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
                key={step.name === "redirecting" ? "form" : step.name}
                initial={{ opacity: 0, x: reduceMotion ? 0 : 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: reduceMotion ? 0 : -16 }}
                transition={{ duration: 0.2 }}
              >
                {step.name === "loading" && (
                  <div className="mt-6 space-y-4 border-t border-hairline pt-6" role="status" aria-label={sr.checkout.loading}>
                    <div className="h-14 rounded-[var(--radius-inner)] bg-fill" />
                    <div className="h-14 rounded-[var(--radius-control)] bg-fill" />
                  </div>
                )}

                {(step.name === "form" || step.name === "redirecting") && (
                  <form onSubmit={pay} noValidate>
                    <div className="mt-6 border-t border-hairline pt-4">
                      {discount?.quote.discount && (
                        <div className="mb-2 flex items-baseline justify-between gap-4 text-t5 text-ink-2">
                          <span>{sr.checkout.discountLine(discount.code)}</span>
                          <span className="tabular-nums">
                            −{formatPrice(discount.quote.discount.savedCents, discount.quote.price.currency)}
                          </span>
                        </div>
                      )}
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="text-t4 text-ink-2">{sr.checkout.total}</span>
                        <span className="text-t3 font-semibold tabular-nums">{total}</span>
                      </div>
                    </div>

                    {step.email ? (
                      <p className="mt-6 text-t5 text-ink-2">{sr.checkout.signedInAs(step.email)}</p>
                    ) : (
                      <div className="mt-6">
                        <label htmlFor="checkout-email" className="mb-2 block text-t5 text-ink-2">
                          {sr.checkout.guestEmailLabel}
                        </label>
                        <input
                          ref={emailRef}
                          id="checkout-email"
                          name="email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          autoCapitalize="none"
                          spellCheck={false}
                          required
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (emailError) setEmailError(null);
                          }}
                          placeholder={sr.checkout.emailPlaceholder}
                          aria-invalid={Boolean(emailError)}
                          aria-describedby={emailError ? "checkout-email-error" : "checkout-email-hint"}
                          disabled={step.name === "redirecting"}
                          className={`h-14 w-full rounded-[var(--radius-inner)] bg-fill px-4 text-t4 text-ink placeholder:text-ink-2 focus:outline-none focus-visible:outline-none light:bg-bg ${
                            emailError ? "shadow-[inset_0_0_0_2px_var(--danger)]" : "focus:shadow-[inset_0_0_0_2px_var(--ink)]"
                          }`}
                        />
                        {emailError ? (
                          <p id="checkout-email-error" role="alert" className="mt-2 text-t5 text-danger">
                            {emailError}
                          </p>
                        ) : (
                          <p id="checkout-email-hint" className="mt-2 text-t5 text-ink-2">
                            {sr.checkout.guestEmailHint}
                          </p>
                        )}
                      </div>
                    )}

                    <DiscountField
                      key={initialCode ?? "none"}
                      slug={trip.slug}
                      initialCode={initialCode}
                      onChange={setDiscount}
                      disabled={step.name === "redirecting"}
                    />

                    {error && (
                      <p role="alert" className="mt-4 text-t5 text-danger">
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={step.name === "redirecting"}
                      className={`${btnPrimary} ${btnLarge} mt-6`}
                    >
                      {step.name === "redirecting" ? sr.checkout.paying : sr.checkout.pay(total)}
                    </button>
                    <p className="mt-4 text-center text-t6 text-ink-2">{sr.checkout.guarantee}</p>
                    <p className="mt-2 flex items-center justify-center gap-2 text-center text-t6 text-ink-2">
                      <LockIcon className="size-4 shrink-0" />
                      {demo ? sr.demo.payNote : sr.checkout.secureGuest}
                    </p>
                  </form>
                )}

                {step.name === "owned" && (
                  <div className="mt-6 border-t border-hairline pt-6 text-center">
                    <div className="mx-auto grid size-14 place-items-center rounded-full text-ink shadow-[inset_0_0_0_1.5px_var(--ink)]">
                      <CheckIcon className="size-7" />
                    </div>
                    <p className="mt-4 text-t4 font-semibold">
                      {step.guest ? sr.checkout.alreadyOwnedGuest : sr.checkout.alreadyOwned}
                    </p>
                    {!step.guest && (
                      <Link href={`/moja-putovanja/${trip.slug}`} className={`${btnSecondary} ${btnLarge} mt-6`}>
                        {sr.checkout.openMaterials}
                      </Link>
                    )}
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
