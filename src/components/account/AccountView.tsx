"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import type { MeResponse } from "@/types";
import { sr } from "@/i18n/sr";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { CheckIcon, ChevronRightIcon, CloseIcon } from "@/components/ui/icons";
import { btnPrimary, btnSecondary } from "@/components/ui/button";
import { track } from "@/components/analytics/track";

export type AccountTrip = { id: string; slug: string; title: string; region: string; coverImage: string };

type State = { status: "loading" } | { status: "error" } | { status: "ready"; me: MeResponse };

const dateFmt = new Intl.DateTimeFormat("sr-Latn-RS", { day: "numeric", month: "long", year: "numeric" });

export function AccountView({
  trips,
  success,
  checkEmail,
  purchasedSlug,
  error,
}: {
  trips: AccountTrip[];
  success: boolean;
  checkEmail: boolean;
  purchasedSlug: string | null;
  error: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [toast, setToast] = useState(success);

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setState({ status: "ready", me: (await res.json()) as MeResponse });
    } catch {
      setState({ status: "error" });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Ukloni ?success=1 iz URL-a (da se toast ne ponavlja pri osvežavanju) i sakrij posle 6s.
  useEffect(() => {
    if (!success) return;
    track("purchase_success", { trip: purchasedSlug, guest: checkEmail });
    // Gost koji nije prijavljen ostaje na poruci „Proveri mejl" (URL se čisti, poruka ostaje u stanju).
    router.replace("/account", { scroll: false });
    const t = window.setTimeout(() => setToast(false), 6000);
    return () => window.clearTimeout(t);
  }, [success, router, purchasedSlug, checkEmail]);

  async function logout() {
    const supabase = hasSupabase ? createClient() : null;
    if (supabase) await supabase.auth.signOut();
    else await fetch("/api/dev-logout", { method: "POST" });
    await load();
    router.refresh();
  }

  const byId = new Map(trips.map((t) => [t.id, t]));

  const me = state.status === "ready" ? state.me : null;

  return (
    <div className="mx-auto max-w-[720px] px-4 pt-4 md:pt-12">
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
            className="glass-solid fixed inset-x-4 top-[calc(var(--safe-top)+8px)] z-50 mx-auto flex max-w-[440px] items-center gap-4 rounded-[var(--radius-panel)] py-3 pr-2 pl-4"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full text-ink shadow-[inset_0_0_0_1.5px_var(--ink)]">
              <CheckIcon className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-t5 font-semibold">{sr.account.successTitle}</p>
              <p className="text-t6 text-ink-2">{sr.account.successText}</p>
            </div>
            <button
              type="button"
              onClick={() => setToast(false)}
              aria-label={sr.account.dismiss}
              className="grid size-11 shrink-0 place-items-center rounded-full text-ink-2 transition-colors hover:bg-fill hover:text-ink"
            >
              <CloseIcon className="size-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <h1 className="px-1 text-t2 font-semibold md:text-d2">{sr.account.myTrips}</h1>
      {me?.user && (
        <p className="mt-1 px-1 text-t5 text-ink-2">
          {me.user.email}
          {me.demo && <span className="text-t6"> · {sr.demo.label}</span>}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 px-1 text-t5 text-danger">
          {sr.checkout.error}
        </p>
      )}

      {state.status === "loading" && (
        <ul className="mt-6 space-y-3" role="status" aria-label={sr.account.loading}>
          {[0, 1].map((i) => (
            <li key={i} className="panel flex gap-4 p-3">
              <div className="size-24 shrink-0 rounded-[var(--radius-inner)] bg-fill" />
              <div className="flex-1 pt-3">
                <div className="h-4 w-3/5 rounded-full bg-fill" />
                <div className="mt-3 h-3 w-2/5 rounded-full bg-fill" />
              </div>
            </li>
          ))}
        </ul>
      )}

      {state.status === "error" && (
        <div className="panel mt-6 p-6">
          <p role="alert" className="text-t4">
            {sr.account.error}
          </p>
          <button type="button" onClick={() => void load()} className={`${btnSecondary} mt-4`}>
            {sr.account.retry}
          </button>
        </div>
      )}

      {me && !me.user && success && checkEmail && (
        <div className="panel mt-6 p-6 text-center md:p-8">
          <div className="mx-auto grid size-20 place-items-center rounded-full text-ink shadow-[inset_0_0_0_1.5px_var(--ink)]">
            <CheckIcon className="size-9" />
          </div>
          <h2 className="mt-6 text-t2 font-semibold">{sr.account.paidTitle}</h2>
          <p className="mx-auto mt-2 max-w-[400px] text-t4 text-ink-2">{sr.account.checkEmailText}</p>
          <p className="mt-4 text-t6 text-ink-2">{sr.account.checkEmailHint}</p>
          <Link href="/" className={`${btnSecondary} mt-6`}>
            {sr.account.browse}
          </Link>
        </div>
      )}

      {me && !me.user && !(success && checkEmail) && (
        <div className="panel mt-6 p-6">
          <p className="text-t4 font-semibold">{sr.account.notSignedIn}</p>
          <p className="mt-1 text-t5 text-ink-2">{sr.account.notSignedInText}</p>
          <Link href="/" className={`${btnPrimary} mt-6`}>
            {sr.account.browse}
          </Link>
        </div>
      )}

      {me?.user && (
        <>
          {me.purchases.length === 0 ? (
            <div className="panel mt-6 p-6">
              <p className="text-t4 font-semibold">{sr.account.empty}</p>
              <Link href="/" className={`${btnPrimary} mt-6`}>
                {sr.account.browse}
              </Link>
            </div>
          ) : (
            <ul className="mt-6 space-y-3">
              {me.purchases.map((p, i) => {
                const trip = byId.get(p.tripId);
                if (!trip) return null;
                return (
                  <motion.li
                    key={p.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * i, type: "spring", stiffness: 260, damping: 30 }}
                  >
                    <Link
                      href={`/trip/${trip.slug}`}
                      className="panel flex gap-4 p-3 transition-colors hover:bg-fill"
                    >
                      <div className="relative size-24 shrink-0 overflow-hidden rounded-[var(--radius-inner)] bg-fill">
                        <Image src={trip.coverImage} alt="" fill sizes="96px" className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1 pt-1">
                        <p className="truncate text-t4 font-semibold">{trip.title}</p>
                        <p className="text-t6 text-ink-2">
                          {p.status !== "paid" && `${sr.account.status[p.status]} · `}
                          {sr.account.purchasedOn(dateFmt.format(new Date(p.createdAt)))}
                        </p>
                        {p.status === "paid" && <p className="mt-3 text-t6 text-ink-2">{sr.account.materialsSoon}</p>}
                      </div>
                      <ChevronRightIcon className="size-5 shrink-0 self-center text-ink-2" />
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
          )}

          {me.demo && <p className="mt-6 px-1 text-t5 text-ink-2">{sr.demo.accountNote}</p>}

          <div className="panel mt-4 px-6">
            <button
              type="button"
              onClick={logout}
              className="flex h-14 w-full items-center justify-between text-t4 transition-opacity hover:opacity-70"
            >
              {sr.account.logout}
              <ChevronRightIcon className="size-5 text-ink-2" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
