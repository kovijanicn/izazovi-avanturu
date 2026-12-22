"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { PartnerStatus } from "@/types";
import { partner as t } from "@/i18n/sr-merch";
import { TopBar } from "@/components/ui/TopBar";
import { ErrorState } from "@/components/ui/ErrorState";
import { btnPrimary, btnSecondary } from "@/components/ui/button";
import { api } from "./api";

const Ctx = createContext<PartnerStatus | null>(null);
export const usePartnerStatus = () => useContext(Ctx)!;

const TABS = [
  { href: "/partner", label: t.nav.orders, match: (p: string) => p === "/partner" || p.startsWith("/partner/porudzbine") },
  { href: "/partner/proizvodi", label: t.nav.products, match: (p: string) => p.startsWith("/partner/proizvodi") },
  { href: "/partner/pregled", label: t.nav.overview, match: (p: string) => p.startsWith("/partner/pregled") },
  { href: "/partner/podesavanja", label: t.nav.settings, match: (p: string) => p.startsWith("/partner/podesavanja") },
  { href: "/partner/kljucevi", label: t.nav.keys, match: (p: string) => p.startsWith("/partner/kljucevi"), partnerOnly: true },
];

/** Okvir partnerske konzole: provera uloge, kartice, poruka o režimu (demo / samo čitanje). */
export function PartnerShell({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<PartnerStatus | null | "error">(null);
  const path = usePathname();
  useEffect(() => {
    api<PartnerStatus>("/api/partner/status")
      .then(setStatus)
      .catch(() => setStatus("error"));
  }, []);

  return (
    <main className="min-h-dvh bg-bg pb-[calc(var(--safe-bottom)+80px)]">
      <TopBar />
      <div className="mx-auto max-w-[1180px] px-4 pt-4 md:px-8 md:pt-8">
        {status === null && (
          <div role="status" aria-label={t.loading} className="space-y-3">
            <div className="h-11 w-72 rounded-[var(--radius-control)] bg-fill" />
            <div className="panel h-80" />
          </div>
        )}
        {status === "error" && <ErrorState onRetry={() => window.location.reload()} />}
        {status && status !== "error" && !status.role && (
          <div className="panel mx-auto mt-8 max-w-[440px] p-6 md:p-8">
            <h1 className="text-t3 font-semibold">{t.notPartner}</h1>
            <p className="mt-2 text-t5 text-ink-2">{t.notPartnerText}</p>
            <Link href={`/login?next=${encodeURIComponent(path)}`} className={`${btnPrimary} mt-6`}>
              {t.signIn}
            </Link>
          </div>
        )}
        {status && status !== "error" && status.role && (
          <Ctx.Provider value={status}>
            <nav aria-label={t.title} className="-mx-4 mb-6 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0">
              <ul className="flex w-max gap-1 rounded-[var(--radius-control)] bg-fill p-1">
                {TABS.filter((x) => !x.partnerOnly || status.role === "partner").map((x) => {
                  const on = x.match(path);
                  return (
                    <li key={x.href}>
                      <Link
                        href={x.href}
                        aria-current={on ? "page" : undefined}
                        className={`flex h-10 items-center rounded-[var(--radius-control)] px-4 text-t5 font-semibold whitespace-nowrap transition-colors ${
                          on ? "bg-elevated text-ink shadow-sm" : "text-ink-2 hover:text-ink"
                        }`}
                      >
                        {x.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            {(status.mode !== "supabase" || !status.writable) && (
              <p className="mb-6 px-1 text-t5 text-ink-2">
                {!status.writable && <span className="font-semibold text-ink">{t.readOnly} </span>}
                {status.message}
              </p>
            )}
            {children}
          </Ctx.Provider>
        )}
      </div>
    </main>
  );
}

/** Greška sa dugmetom „Pokušaj ponovo". */
export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="panel p-6">
      <p role="alert" className="text-t4">
        {t.error}
      </p>
      <button type="button" onClick={onRetry} className={`${btnSecondary} mt-4`}>
        {t.retry}
      </button>
    </div>
  );
}

/** Oznaka statusa porudžbine (bez boja semafora: samo nijanse, akcenat za „Nova"). */
export function StatusPill({ status, label }: { status: string; label: string }) {
  const cls =
    status === "new"
      ? "bg-accent text-on-accent"
      : status === "cancelled" || status === "returned"
        ? "bg-fill text-ink-2 line-through decoration-1"
        : status === "delivered"
          ? "bg-fill text-ink-2"
          : "bg-ink text-bg";
  return <span className={`inline-flex h-7 items-center rounded-[var(--radius-control)] px-3 text-t6 font-semibold whitespace-nowrap ${cls}`}>{label}</span>;
}
