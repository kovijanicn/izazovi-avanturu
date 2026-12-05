"use client";

import { useState } from "react";
import Link from "next/link";
import type { LockedError } from "@/types";
import { sr } from "@/i18n/sr";
import { LockIcon } from "@/components/ui/icons";
import { btnPrimary } from "@/components/ui/button";
import { useToast } from "@/components/ui/Toast";
import { formatDateTime } from "@/components/ui/format";

/** Privremeno zaključan pristup (limiti ili deljenje naloga): objašnjenje + nov link za otključavanje. */
export function LockScreen({ lock }: { lock: LockedError }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const reason = lock.reason === "sharing" ? sr.materials.lockedSharing : lock.reason === "rate" ? sr.materials.lockedRate : sr.materials.lockedManual;

  async function resend() {
    setBusy(true);
    try {
      const res = await fetch("/api/account/unlock", { method: "POST" });
      if (res.status === 429) {
        toast.show({ title: sr.checkout.rateLimited, kind: "error" });
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      toast.show({ title: sr.materials.lockedSent, text: sr.materials.lockedSentText(lock.emailHint) });
    } catch {
      toast.show({ title: sr.checkout.error, kind: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[440px] px-2 py-16 text-center md:py-20" role="alert">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-fill">
        <LockIcon className="size-6" />
      </span>
      <h1 className="mt-6 text-t2 font-semibold text-balance">{sr.materials.lockedTitle}</h1>
      <p className="mt-3 text-t4 text-ink-2">{reason}</p>
      <p className="mt-4 text-t4">{sr.materials.lockedEmail(lock.emailHint)}</p>
      <button type="button" onClick={resend} disabled={busy} className={`${btnPrimary} mt-8`}>
        {busy ? sr.materials.lockedResending : sr.materials.lockedResend}
      </button>
      <p className="mt-6 text-t5 text-ink-2 tabular-nums">{sr.materials.lockedUntil(formatDateTime(lock.until))}</p>
      <p className="mt-2 text-t5 text-ink-2">{sr.materials.lockedLicense}</p>
      <Link href="/account" className="mt-4 inline-flex h-11 items-center text-t5 text-ink underline-offset-4 hover:underline">
        {sr.materials.back}
      </Link>
    </div>
  );
}
