"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { AdminLock, AdminPurchase, FingerprintResult } from "@/types";
import { sr } from "@/i18n/sr";
import { formatPrice } from "@/lib/pricing";
import { btnSecondary } from "@/components/ui/button";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/Toast";
import { formatDateLong, formatDateTime } from "@/components/ui/format";
import { AdminShell } from "./AdminShell";
import { AdminPanel, Field, inputCls } from "./ui";

const t = sr.admin.protection;
type Load<T> = T | null | "error";

function useList<T>(url: string) {
  const [data, setData] = useState<Load<T[]>>(null);
  const load = useCallback(() => {
    fetch(url, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setData)
      .catch(() => setData("error"));
  }, [url]);
  useEffect(load, [load]);
  return [data, load] as const;
}

function LoadState({ data, onRetry }: { data: Load<unknown[]>; onRetry: () => void }) {
  if (data === null) return <div role="status" aria-label={sr.admin.loading} className="h-24 rounded-[var(--radius-inner)] bg-fill" />;
  if (data === "error")
    return (
      <div>
        <p role="alert" className="text-t4">
          {sr.admin.error}
        </p>
        <button type="button" onClick={onRetry} className={`${btnSecondary} mt-4`}>
          {sr.account.retry}
        </button>
      </div>
    );
  return null;
}

function Purchases({ writable }: { writable: boolean }) {
  const [list, reload] = useList<AdminPurchase>("/api/admin/purchases");
  const [busy, setBusy] = useState<string | null>(null);
  const toast = useToast();

  async function refund(p: AdminPurchase) {
    const force = !p.refund.eligible;
    if (!window.confirm(force ? t.refundForceConfirm : t.refundConfirm)) return;
    setBusy(p.id);
    try {
      const res = await fetch(`/api/admin/purchases/${p.id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(force ? { force: true } : {}),
      });
      if (!res.ok) throw new Error(String(res.status));
      toast.show({ title: t.refunded });
      reload();
    } catch {
      toast.show({ title: t.refundFailed, kind: "error" });
    } finally {
      setBusy(null);
    }
  }

  return (
    <AdminPanel title={t.purchases}>
      <p className="text-t5 text-ink-2">{t.purchasesText}</p>
      <LoadState data={list} onRetry={reload} />
      {Array.isArray(list) && list.length === 0 && <p className="text-t4">{t.empty}</p>}
      {Array.isArray(list) && list.length > 0 && (
        <ul className="divide-y divide-hairline">
          {list.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-t4 font-semibold">{p.tripTitle}</p>
                <p className="truncate text-t5 text-ink-2">
                  {p.email ?? t.unknownEmail} · {formatDateLong(p.createdAt)}
                  {p.amountCents > 0 && ` · ${formatPrice(p.amountCents)}`}
                </p>
                <p className="text-t5 text-ink-2 tabular-nums">
                  {t.usage(p.daysOpened.length, p.pdfDownloads)} · {t.until(formatDateLong(p.refund.guaranteeEndsAt))}
                </p>
                <p className="text-t5">
                  {p.status === "refunded"
                    ? sr.account.status.refunded
                    : p.refund.eligible
                      ? t.eligible
                      : `${t.notEligible}: ${p.refund.reasons.map((r) => t.reasons[r]).join(", ")}`}
                  {p.flagged && <span className="text-danger"> · {t.flagged}</span>}
                </p>
              </div>
              {writable && p.status === "paid" && (
                <button type="button" onClick={() => void refund(p)} disabled={busy !== null} className={btnSecondary}>
                  {p.refund.eligible ? t.refund : t.refundForce}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </AdminPanel>
  );
}

function Locks({ writable }: { writable: boolean }) {
  const [list, reload] = useList<AdminLock>("/api/admin/locks");
  async function unlock(id: string) {
    await fetch(`/api/admin/locks/${id}/unlock`, { method: "POST" });
    reload();
  }
  return (
    <AdminPanel title={t.locks}>
      <LoadState data={list} onRetry={reload} />
      {Array.isArray(list) && list.length === 0 && <p className="text-t4">{t.locksEmpty}</p>}
      {Array.isArray(list) && list.length > 0 && (
        <ul className="divide-y divide-hairline">
          {list.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-t4 font-semibold">{l.email ?? l.userId}</p>
                <p className="text-t5 text-ink-2 tabular-nums">
                  {t.lockReason[l.reason]}
                  {l.details && ` (${l.details})`} · {formatDateTime(l.createdAt)}
                </p>
                <p className="text-t5">{l.active ? t.lockActive : t.lockDone}</p>
              </div>
              {writable && l.active && (
                <button type="button" onClick={() => void unlock(l.id)} className={btnSecondary}>
                  {t.unlock}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </AdminPanel>
  );
}

function Fingerprint() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<FingerprintResult | "error" | null>(null);
  const [busy, setBusy] = useState(false);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/fingerprint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setResult((await res.json()) as FingerprintResult);
    } catch {
      setResult("error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminPanel title={t.fingerprint}>
      <p className="text-t5 text-ink-2">{t.fingerprintText}</p>
      <form onSubmit={check} className="space-y-4">
        <Field label={t.fingerprintLabel}>
          {(props) => <textarea {...props} value={text} onChange={(e) => setText(e.target.value)} rows={6} className={`${inputCls} py-3`} />}
        </Field>
        <button type="submit" disabled={busy || !text.trim()} className={btnSecondary}>
          {t.fingerprintSubmit}
        </button>
      </form>
      {result === "error" && (
        <p role="alert" className="text-t5 text-danger">
          {sr.admin.error}
        </p>
      )}
      {result && result !== "error" && (
        <div role="status" className="text-t4">
          {result.matches.length > 0 ? (
            <ul className="space-y-1">
              {result.matches.map((m) => (
                <li key={m.userId} className="font-semibold">
                  {t.fingerprintMatch(m.email ?? m.userId, m.occurrences)}
                </li>
              ))}
            </ul>
          ) : result.marks.length > 0 ? (
            <p>{t.fingerprintUnknown(result.marks.length)}</p>
          ) : (
            <p>{t.fingerprintNone}</p>
          )}
        </div>
      )}
    </AdminPanel>
  );
}

export function AdminProtection() {
  return (
    <AdminShell next="/admin/zastita">
      {(status) => (
        <>
          <Link href="/admin" className="inline-flex h-11 items-center gap-1 px-1 text-t5 text-ink-2 hover:text-ink">
            <ChevronLeftIcon className="size-5" />
            {sr.admin.back}
          </Link>
          <h1 className="mt-2 px-1 text-t2 font-semibold md:text-d2">{t.title}</h1>
          <div className="mt-6 space-y-6">
            <Purchases writable={status.writable} />
            <Locks writable={status.writable} />
            <Fingerprint />
          </div>
        </>
      )}
    </AdminShell>
  );
}
