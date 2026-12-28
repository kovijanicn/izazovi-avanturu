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
  const owned = (me?.purchases ?? []).flatMap((purchase) => {
    const trip = byId.get(purchase.tripId);
    return trip ? [{ purchase, trip }] : [];
  });

  return (
    <div className="mx-auto w-full max-w-[1000px] px-5 pt-4 md:pt-12">
      <h1 className="text-[36px] leading-[1.05] font-semibold tracking-[-0.02em] md:text-d2">{sr.account.myTrips}</h1>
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
        <div className="mt-6 max-w-[520px]">
          <p role="alert" className="text-t4">
            {sr.account.error}
          </p>
          <button type="button" onClick={() => void load()} className={`${btnSecondary} mt-4`}>
            {sr.account.retry}
          </button>
        </div>
      )}

      {me && !me.user && checkEmailPanel && (
        <div className="mx-auto mt-10 max-w-[520px] text-center md:mt-16">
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

      {me && !me.user && !checkEmailPanel && (
        <div className="mt-6 max-w-[520px]">
          <p className="text-t4 text-pretty">{sr.account.notSignedInText}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/login?next=/account" className={`${btnPrimary} h-14 max-md:w-full`}>
              {sr.account.signIn}
            </Link>
            <Link href="/" className={`${btnSecondary} h-14 max-md:w-full`}>
              {sr.account.browse}
            </Link>
          </div>
        </div>
      )}

      {me?.user && (
        <>
          {owned.length === 0 ? (
            <div className="mt-6 max-w-[520px]">
              <p className="text-t4 font-semibold">{sr.account.empty}</p>
              <Link href="/" className={`${btnPrimary} mt-6`}>
                {sr.account.browse}
              </Link>
            </div>
          ) : (
            <ul className={`mt-6 grid gap-4 md:mt-8 md:gap-6 ${owned.length > 1 ? "md:grid-cols-2" : ""}`}>
              {owned.map(({ purchase: p, trip }, i) => (
                <motion.li
                  key={p.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * i, type: "spring", stiffness: 260, damping: 30 }}
                >
                  {/* Ista kartica kao na početnoj: fotografija, naslov na njoj, jedno dugme. */}
                  <Link
                    href={p.status === "paid" ? `/moja-putovanja/${trip.slug}` : `/trip/${trip.slug}`}
                    className={`group relative flex aspect-[5/4] flex-col justify-end overflow-hidden rounded-[var(--radius-panel)] bg-fill p-5 text-on-photo focus-visible:outline-offset-4 md:p-7 ${owned.length > 1 ? "" : "md:aspect-[2/1]"}`}
                  >
                    <Image
                      src={trip.coverImage}
                      alt=""
                      fill
                      priority={i < 2}
                      sizes={owned.length > 1 ? "(min-width: 768px) 480px, 100vw" : "(min-width: 1000px) 960px, 100vw"}
                      className="object-cover transition-transform duration-500 ease-[var(--ease-spring-out)] group-hover:scale-[1.03]"
                    />
                    <span aria-hidden className="absolute inset-x-0 bottom-0 h-3/4 bg-[linear-gradient(180deg,transparent,rgb(0_0_0/0.8))]" />
                    <span className="relative text-t2 font-semibold">{trip.title}</span>
                    <span className="relative mt-1 text-t5">
                      {p.status === "paid" ? trip.region : `${trip.region} · ${sr.account.status[p.status]}`}
                    </span>
                    {p.status === "paid" && (
                      <span className="relative mt-4 inline-flex h-12 items-center self-start rounded-full bg-accent px-6 text-t4 font-semibold text-on-accent transition-colors group-hover:bg-accent-hover">
                        {sr.account.open}
                      </span>
                    )}
                  </Link>
                </motion.li>
              ))}
            </ul>
          )}

          <section aria-labelledby="account-title" className="mt-14 max-w-[640px] md:mt-20">
            <h2 id="account-title" className="text-t3 font-semibold md:text-d3">
              {sr.account.title}
            </h2>
            <p className="mt-1 text-t4 break-words">
              {me.user.email}
              {me.demo && <span className="text-ink-2"> · {sr.demo.label}</span>}
            </p>
            <p className="mt-2 text-t5 text-ink-2">{sr.account.otherDevice}</p>
            {me.demo && <p className="mt-2 text-t5 text-ink-2">{sr.demo.accountNote}</p>}
            <div className="mt-4 divide-y divide-hairline border-y border-hairline">
            <button
              type="button"
              onClick={() => void resendLink(me.user!.email)}
              className="flex h-14 w-full items-center justify-between text-t4 transition-opacity hover:opacity-70"
            >
              {sr.account.sendLinkAgain}
              <ChevronRightIcon className="size-5 text-ink-2" />
            </button>
            <DevicesSection onSignedOutAll={() => router.push("/login?next=/account")} />
            <button
              type="button"
              onClick={logout}
              className="flex h-14 w-full items-center justify-between text-t4 transition-opacity hover:opacity-70"
            >
              {sr.account.logout}
              <ChevronRightIcon className="size-5 text-ink-2" />
            </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
