"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { AdminTrip } from "@/types";
import { sr } from "@/i18n/sr";
import { formatPrice } from "@/lib/pricing";
import { ChevronRightIcon } from "@/components/ui/icons";
import { btnPrimary, btnSecondary } from "@/components/ui/button";
import { AdminShell } from "./AdminShell";

function List({ writable }: { writable: boolean }) {
  const [trips, setTrips] = useState<AdminTrip[] | null | "error">(null);
  const load = () => {
    setTrips(null);
    fetch("/api/admin/trips", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setTrips)
      .catch(() => setTrips("error"));
  };
  useEffect(load, []);

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="px-1 text-t2 font-semibold md:text-d2">{sr.admin.trips}</h1>
        {writable && (
          <Link href="/admin/new" className={btnPrimary}>
            {sr.admin.newTrip}
          </Link>
        )}
      </div>
      {trips === null && <div role="status" aria-label={sr.admin.loading} className="panel mt-6 h-80" />}
      {trips === "error" && (
        <div className="panel mt-6 p-6">
          <p role="alert" className="text-t4">
            {sr.admin.error}
          </p>
          <button type="button" onClick={load} className={`${btnSecondary} mt-4`}>
            {sr.account.retry}
          </button>
        </div>
      )}
      {Array.isArray(trips) && trips.length === 0 && <p className="panel mt-6 p-6 text-t4">{sr.admin.empty}</p>}
      {Array.isArray(trips) && trips.length > 0 && (
        <ul className="panel mt-6 divide-y divide-hairline px-3">
          {trips.map((t) => (
            <li key={t.id}>
              <Link href={`/admin/${t.id}`} aria-label={sr.admin.edit(t.title)} className="flex items-center gap-4 py-3">
                <div className="relative size-12 shrink-0 overflow-hidden rounded-[var(--radius-inner)] bg-fill">
                  <Image src={t.coverImage} alt="" fill sizes="48px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-t4 font-semibold">{t.title}</p>
                  <p className="truncate text-t6 text-ink-2">
                    /{t.slug} · {t.published ? sr.admin.published : sr.admin.hidden}
                  </p>
                </div>
                <span className="shrink-0 text-t5 tabular-nums">{formatPrice(t.salePriceCents ?? t.priceCents)}</span>
                <ChevronRightIcon className="size-5 shrink-0 text-ink-2" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href="/admin/zastita" className="panel mt-6 flex h-14 items-center justify-between px-6 text-t4 transition-colors hover:bg-fill">
        {sr.admin.protection.nav}
        <ChevronRightIcon className="size-5 text-ink-2" />
      </Link>
    </>
  );
}

export function AdminTripList() {
  return <AdminShell next="/admin">{(status) => <List writable={status.writable} />}</AdminShell>;
}
