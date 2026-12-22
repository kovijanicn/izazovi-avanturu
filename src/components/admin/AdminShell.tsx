"use client";

import Link from "next/link";
import { sr } from "@/i18n/sr";
import { TopBar } from "@/components/ui/TopBar";
import { ErrorState } from "@/components/ui/ErrorState";
import { btnPrimary } from "@/components/ui/button";
import { useAdminStatus } from "./useAdminStatus";
import type { AdminStatus } from "@/types";

/** Okvir admina: provera pristupa (status), poruka o režimu, sadržaj. */
export function AdminShell({ children, next }: { children: (status: AdminStatus) => React.ReactNode; next: string }) {
  const status = useAdminStatus();
  return (
    <main className="min-h-dvh bg-bg pb-[calc(var(--safe-bottom)+80px)]">
      <TopBar />
      <div className="mx-auto max-w-[980px] px-4 pt-4 md:px-8 md:pt-12">
        {status === null && (
          <div role="status" aria-label={sr.admin.loading} className="space-y-3">
            <div className="h-9 w-48 rounded-[var(--radius-control)] bg-fill" />
            <div className="panel h-64" />
          </div>
        )}
        {status === "error" && <ErrorState onRetry={() => window.location.reload()} />}
        {status && status !== "error" && !status.isAdmin && (
          <div className="panel mx-auto mt-8 max-w-[440px] p-6 md:p-8">
            <h1 className="text-t3 font-semibold">{sr.admin.notAdmin}</h1>
            <p className="mt-2 text-t5 text-ink-2">{sr.admin.notAdminText}</p>
            <Link href={`/login?next=${encodeURIComponent(next)}`} className={`${btnPrimary} mt-6`}>
              {sr.admin.signIn}
            </Link>
          </div>
        )}
        {status && status !== "error" && status.isAdmin && (
          <>
            {status.mode !== "supabase" && (
              <p className="mb-6 px-1 text-t5 text-ink-2">
                {!status.writable && <span className="font-semibold text-ink">{sr.admin.readOnly}. </span>}
                {status.message}
              </p>
            )}
            {children(status)}
          </>
        )}
      </div>
    </main>
  );
}
