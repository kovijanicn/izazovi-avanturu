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
import { CheckIcon, CloseIcon } from "@/components/ui/icons";

export type AccountTrip = { id: string; slug: string; title: string; region: string; coverImage: string };

type State = { status: "loading" } | { status: "error" } | { status: "ready"; me: MeResponse };

const dateFmt = new Intl.DateTimeFormat("sr-Latn-RS", { day: "numeric", month: "long", year: "numeric" });

export function AccountView({ trips, success, error }: { trips: AccountTrip[]; success: boolean; error: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [toast, setToast] = useState(success);

  const load = useCallback(async () => {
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
    router.replace("/account", { scroll: false });
    const t = window.setTimeout(() => setToast(false), 6000);
    return () => window.clearTimeout(t);
  }, [success, router]);

  async function logout() {
    const supabase = hasSupabase ? createClient() : null;
    if (supabase) await supabase.auth.signOut();
    else await fetch("/api/dev-logout", { method: "POST" });
    await load();
    router.refresh();
  }

  const byId = new Map(trips.map((t) => [t.id, t]));

  return (
    <div className="mx-auto max-w-[720px] px-4 pt-6 md:pt-10">
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
            className="glass-strong fixed inset-x-4 top-[calc(var(--safe-top)+12px)] z-50 mx-auto flex max-w-[440px] items-center gap-3 rounded-[20px] bg-[#141418]/70 p-3 pr-2 shadow-[0_20px_50px_rgb(0_0_0/0.45)]"
          >
            <motion.span
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 18, delay: 0.15 }}
              className="grid size-10 shrink-0 place-items-center rounded-full bg-success text-black"
            >
              <CheckIcon className="size-5" />
            </motion.span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold">{sr.account.successTitle}</p>
              <p className="text-[13px] text-white/65">{sr.account.successText}</p>
            </div>
            <button
              type="button"
              onClick={() => setToast(false)}
              aria-label={sr.account.dismiss}
              className="grid size-11 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
            >
              <CloseIcon className="size-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <h1 className="text-[32px] font-semibold title-tight md:text-[40px]">{sr.account.title}</h1>

      {error && (
        <p role="alert" className="mt-3 text-[14px] text-[#ff9a8a]">
          {sr.checkout.error}
        </p>
      )}

      {state.status === "loading" && (
        <p className="mt-6 text-[15px] text-white/60" role="status">
          {sr.account.loading}
        </p>
      )}

      {state.status === "error" && (
        <p className="mt-6 text-[15px] text-[#ff9a8a]" role="alert">
          {sr.account.error}
        </p>
      )}

      {state.status === "ready" && !state.me.user && (
        <div className="glass mt-6 rounded-[var(--radius-card)] p-6">
          <p className="text-[17px] font-semibold">{sr.account.notSignedIn}</p>
          <p className="mt-1 text-[14px] text-white/65">{sr.account.notSignedInText}</p>
          <Link
            href="/"
            className="mt-5 inline-flex h-12 items-center rounded-[var(--radius-button)] bg-accent px-6 text-[15px] font-semibold text-black transition-colors hover:bg-accent-hover"
          >
            {sr.account.browse}
          </Link>
        </div>
      )}

      {state.status === "ready" && state.me.user && (
        <>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[14px] text-white/60">{sr.account.signedInAs(state.me.user.email)}</p>
            <button
              type="button"
              onClick={logout}
              className="h-11 rounded-full px-4 text-[14px] font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              {sr.account.logout}
            </button>
          </div>

          <h2 className="mt-8 mb-3 text-[20px] font-semibold title-tight">{sr.account.myTrips}</h2>

          {state.me.purchases.length === 0 ? (
            <div className="glass rounded-[var(--radius-card)] p-6">
              <p className="text-[15px] text-white/70">{sr.account.empty}</p>
              <Link
                href="/"
                className="mt-5 inline-flex h-12 items-center rounded-[var(--radius-button)] bg-accent px-6 text-[15px] font-semibold text-black transition-colors hover:bg-accent-hover"
              >
                {sr.account.browse}
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {state.me.purchases.map((p, i) => {
                const trip = byId.get(p.tripId);
                if (!trip) return null;
                return (
                  <motion.li
                    key={p.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * i, type: "spring", stiffness: 260, damping: 30 }}
                    className="glass flex flex-col gap-4 rounded-[var(--radius-card)] p-3 sm:flex-row sm:items-center sm:pr-5"
                  >
                    <Link href={`/trip/${trip.slug}`} className="flex min-w-0 flex-1 items-center gap-4">
                      <div className="relative size-20 shrink-0 overflow-hidden rounded-[20px] bg-white/5">
                        <Image src={trip.coverImage} alt="" fill sizes="80px" className="object-cover" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[17px] font-semibold title-tight">{trip.title}</p>
                        <p className="truncate text-[13px] text-white/60">{trip.region}</p>
                        <p className="mt-1.5 flex items-center gap-2 text-[12px] text-white/50">
                          <span
                            className={`rounded-full px-2 py-0.5 font-medium ${
                              p.status === "paid"
                                ? "bg-success/15 text-success"
                                : p.status === "pending"
                                  ? "bg-white/10 text-white/70"
                                  : "bg-white/5 text-white/45"
                            }`}
                          >
                            {sr.account.status[p.status]}
                          </span>
                          {sr.account.purchasedOn(dateFmt.format(new Date(p.createdAt)))}
                        </p>
                      </div>
                    </Link>
                    {p.status === "paid" && (
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="flex h-11 shrink-0 cursor-not-allowed items-center justify-center gap-2 rounded-[var(--radius-button)] bg-white/10 px-4 text-[14px] font-medium text-white/55"
                      >
                        {sr.account.openMaterials}
                        <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[11px] font-semibold text-accent">
                          {sr.account.soon}
                        </span>
                      </button>
                    )}
                  </motion.li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
