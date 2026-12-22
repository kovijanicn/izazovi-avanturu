"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import type { MeResponse } from "@/types";
import { sr } from "@/i18n/sr";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { CheckIcon, ChevronRightIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/Toast";
import { ListSkeleton } from "@/components/ui/Skeletons";
import { btnPrimary, btnSecondary } from "@/components/ui/button";
import { track } from "@/components/analytics/track";
import { formatDateLong } from "@/components/ui/format";
import { DevicesSection } from "./DevicesSection";

export type AccountTrip = { id: string; slug: string; title: string; region: string; coverImage: string };

type State = { status: "loading" } | { status: "error" } | { status: "ready"; me: MeResponse };


export function AccountView({
  trips,
  success,
  checkEmail,
  purchasedSlug,
  error,
  unlocked = false,
  unlockError = false,
}: {
  trips: AccountTrip[];
  success: boolean;
  checkEmail: boolean;
  purchasedSlug: string | null;
  error: boolean;
  unlocked?: boolean;
  unlockError?: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const toast = useToast();
  // „Plaćeno, proveri mejl" živi samo u memoriji ove stranice: uzima se iz URL-a pri prvom prikazu,
  // a URL se odmah čisti. Posle osvežavanja ili kad korisnik postane prijavljen, panela nema.
  const [checkEmailPanel] = useState(success && checkEmail);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setState({ status: "loading" });
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setState({ status: "ready", me: (await res.json()) as MeResponse });
    } catch {
      if (!quiet) setState({ status: "error" });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Ukloni ?success=1&check_email=1 iz URL-a (da se poruka ne ponavlja pri osvežavanju);
  // prijavljenom pokaži toast, gostu panel „Proveri mejl" (samo dok je ova stranica otvorena).
  const handledSuccess = useRef(false);
  useEffect(() => {
    if (!success || handledSuccess.current || state.status !== "ready") return;
    handledSuccess.current = true;
    track("purchase_success", { trip: purchasedSlug, guest: checkEmail });
    if (state.me.user) toast.show({ title: sr.account.successTitle, text: sr.account.successText });
    router.replace("/account", { scroll: false });
  }, [success, state, router, purchasedSlug, checkEmail, toast]);

  // Dok gost čeka mejl: kad se vrati na karticu (npr. otvorio je link u drugoj), proveri prijavu tiho.
  const waitingForLink = checkEmailPanel && state.status === "ready" && !state.me.user;
  useEffect(() => {
    if (!waitingForLink) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") void load(true);
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [waitingForLink, load]);

  // Posle linka za otključavanje iz mejla.
  const handledUnlock = useRef(false);
  useEffect(() => {
    if (!unlocked || handledUnlock.current) return;
    handledUnlock.current = true;
    toast.show({ title: sr.account.unlocked, text: sr.account.unlockedText });
    router.replace("/account", { scroll: false });
  }, [unlocked, router, toast]);

  async function resendLink(email: string) {
    try {
      const res = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, next: "/account" }),
      });
      if (!res.ok) throw new Error(String(res.status));
      toast.show({ title: sr.account.linkSent, text: sr.account.linkSentText(email) });
    } catch {
      toast.show({ title: sr.checkout.error, kind: "error" });
    }
  }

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
    <div className="mx-auto w-full max-w-[720px] px-4 pt-4 md:pt-12">

      <h1 className="text-t2 font-semibold md:text-d2">{sr.account.myTrips}</h1>
      {me?.user && (
        <p className="mt-1 text-t5 text-ink-2">
          {me.user.email}
          {me.demo && <span className="text-t6"> · {sr.demo.label}</span>}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 text-t5 text-danger">
          {sr.checkout.error}
        </p>
      )}
      {unlockError && (
        <p role="alert" className="mt-4 text-t5 text-danger">
          {sr.account.unlockError}
        </p>
      )}

      {state.status === "loading" && <ListSkeleton />}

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

      {me && !me.user && checkEmailPanel && (
        <div className="panel mt-6 p-6 text-center md:p-8">
          <div className="mx-auto grid size-20 place-items-center rounded-[var(--radius-control)] text-ink shadow-[inset_0_0_0_1.5px_var(--ink)]">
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

      {me && !me.user && !checkEmailPanel && (
        <div className="panel mt-6 p-6">
          <p className="text-t4 font-semibold">{sr.account.notSignedIn}</p>
          <p className="mt-1 text-t5 text-ink-2">{sr.account.notSignedInText}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/" className={btnPrimary}>
              {sr.account.browse}
            </Link>
            <Link href="/login?next=/account" className={btnSecondary}>
              {sr.account.signIn}
            </Link>
          </div>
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
            <ul className="mt-6 border-t border-hairline">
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
                      href={p.status === "paid" ? `/moja-putovanja/${trip.slug}` : `/trip/${trip.slug}`}
                      className="flex gap-4 border-b border-hairline py-4 transition-colors hover:bg-fill"
                    >
                      <div className="relative size-24 shrink-0 overflow-hidden rounded-[var(--radius-inner)] bg-fill">
                        <Image src={trip.coverImage} alt="" fill sizes="96px" className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1 pt-1">
                        <p className="truncate text-t4 font-semibold">{trip.title}</p>
                        <p className="text-t6 text-ink-2">
                          {p.status !== "paid" && `${sr.account.status[p.status]} · `}
                          {sr.account.purchasedOn(formatDateLong(p.createdAt))}
                        </p>
                        {p.status === "paid" && (
                          <span className="mt-3 inline-flex h-9 items-center rounded-[var(--radius-control)] bg-fill px-4 text-t5 font-semibold light:bg-fill-2">
                            {sr.account.open}
                          </span>
                        )}
                      </div>
                      <ChevronRightIcon className="size-5 shrink-0 self-center text-ink-2" />
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
          )}

          <p className="mt-6 text-t5 text-ink-2">{sr.account.otherDevice}</p>
          {me.demo && <p className="mt-2 text-t6 text-ink-2">{sr.demo.accountNote}</p>}

          <div className="mt-6 divide-y divide-hairline border-y border-hairline">
            <button
              type="button"
              onClick={() => void resendLink(me.user!.email)}
              className="flex h-14 w-full items-center justify-between text-t4 transition-opacity hover:opacity-70"
            >
              {sr.account.sendLinkAgain}
              <ChevronRightIcon className="size-5 text-ink-2" />
            </button>
            <button
              type="button"
              onClick={logout}
              className="flex h-14 w-full items-center justify-between text-t4 transition-opacity hover:opacity-70"
            >
              {sr.account.logout}
              <ChevronRightIcon className="size-5 text-ink-2" />
            </button>
          </div>

          <DevicesSection onSignedOutAll={() => router.push("/login?next=/account")} />
        </>
      )}
    </div>
  );
}
