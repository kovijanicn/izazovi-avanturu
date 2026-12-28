"use client";

import { useCallback, useState } from "react";
import type { DevicesResponse } from "@/types";
import { sr } from "@/i18n/sr";
import { btnSecondary } from "@/components/ui/button";
import { ChevronRightIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/Toast";
import { formatDateTime } from "@/components/ui/format";

type State = { status: "loading" } | { status: "error" } | { status: "ready"; data: DevicesResponse };

/** Red „Uređaji" koji se otvara na dodir: prijavljeni uređaji (najviše 3), odjava jednog i „Odjavi sve uređaje". */
export function DevicesSection({ onSignedOutAll }: { onSignedOutAll: () => void }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [busy, setBusy] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/account/devices", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setState({ status: "ready", data: (await res.json()) as DevicesResponse });
    } catch {
      setState({ status: "error" });
    }
  }, []);

  async function signOut(id: string) {
    setBusy(id);
    try {
      const res = await fetch(`/api/account/devices/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) throw new Error(String(res.status));
      toast.show({ title: sr.account.devices.signedOut });
      await load();
    } catch {
      toast.show({ title: sr.checkout.error, kind: "error" });
    } finally {
      setBusy(null);
    }
  }

  async function signOutAll() {
    if (!window.confirm(sr.account.devices.signOutAllConfirm)) return;
    setBusy("all");
    try {
      const res = await fetch("/api/account/devices/logout-all", { method: "POST" });
      if (!res.ok) throw new Error(String(res.status));
      onSignedOutAll();
    } catch {
      toast.show({ title: sr.checkout.error, kind: "error" });
      setBusy(null);
    }
  }

  return (
    <details
      className="group"
      onToggle={(e) => {
        if (e.currentTarget.open) void load();
      }}
    >
      <summary className="flex h-14 cursor-pointer list-none items-center justify-between text-t4 transition-opacity hover:opacity-70 [&::-webkit-details-marker]:hidden">
        {sr.account.devices.title}
        <ChevronRightIcon className="size-5 text-ink-2 transition-transform group-open:rotate-90" />
      </summary>
      <div className="pb-4">
      {state.status === "ready" && <p className="text-t5 text-ink-2">{sr.account.devices.text(state.data.maxDevices)}</p>}

      {state.status === "loading" && (
        <div role="status" aria-label={sr.account.devices.loading} className="space-y-4 py-4">
          <div className="h-4 w-40 rounded-full bg-fill" />
          <div className="h-4 w-56 rounded-full bg-fill" />
        </div>
      )}

      {state.status === "error" && (
        <div className="py-2">
          <p role="alert" className="text-t4">
            {sr.account.devices.error}
          </p>
          <button type="button" onClick={() => void load()} className={`${btnSecondary} mt-4`}>
            {sr.account.retry}
          </button>
        </div>
      )}

      {state.status === "ready" && (
        <div className="mt-2 divide-y divide-hairline">
          <ul className="divide-y divide-hairline">
            {state.data.devices.map((d) => (
              <li key={d.id} className="flex min-h-16 items-center gap-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-t4">{d.name}</p>
                  <p className="text-t5 text-ink-2 tabular-nums">
                    {d.current ? sr.account.devices.current : sr.account.devices.lastSeen(formatDateTime(d.lastSeenAt))}
                  </p>
                </div>
                {!d.current && (
                  <button
                    type="button"
                    onClick={() => void signOut(d.id)}
                    disabled={busy !== null}
                    aria-label={sr.account.devices.signOutLabel(d.name)}
                    className="inline-flex h-11 shrink-0 items-center rounded-full bg-fill px-4 text-t5 font-semibold transition-colors hover:bg-fill-2 disabled:opacity-60"
                  >
                    {sr.account.devices.signOut}
                  </button>
                )}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => void signOutAll()}
            disabled={busy !== null}
            className="flex h-14 w-full items-center justify-between text-t4 transition-opacity hover:opacity-70 disabled:opacity-60"
          >
            {sr.account.devices.signOutAll}
            <ChevronRightIcon className="size-5 text-ink-2" />
          </button>
        </div>
      )}
      </div>
    </details>
  );
}
