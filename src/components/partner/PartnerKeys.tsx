"use client";

import { useState } from "react";
import type { MerchApiKeyCreated, PartnerKeysResponse } from "@/types";
import { partner as t } from "@/i18n/sr-merch";
import { formatDateTime } from "@/components/ui/format";
import { btnPrimary } from "@/components/ui/button";
import { Field, inputCls } from "@/components/admin/ui";
import { CopyButton } from "@/components/merch/CopyButton";
import { api, useLoad } from "./api";
import { LoadError, usePartnerStatus } from "./PartnerShell";

const k = t.keys;

/** API ključevi: novi (tajna samo jednom), opoziv, poslednji pozivi. */
export function PartnerKeys() {
  const status = usePartnerStatus();
  const ro = !status.writable;
  const [data, , reload] = useLoad<PartnerKeysResponse>("/api/partner/keys");
  const [name, setName] = useState("");
  const [created, setCreated] = useState<MerchApiKeyCreated | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setErr(null);
    try {
      setCreated(await api<MerchApiKeyCreated>("/api/partner/keys", { method: "POST", body: { name: name.trim() } }));
      setName("");
      reload();
    } catch {
      setErr(t.error);
    }
    setBusy(false);
  }

  async function revoke(id: string) {
    if (!window.confirm(k.revokeConfirm)) return;
    try {
      await api(`/api/partner/keys/${id}`, { method: "DELETE" });
      if (created?.key.id === id) setCreated(null);
      reload();
    } catch {
      setErr(t.error);
    }
  }

  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return (
    <>
      <h1 className="px-1 text-t2 font-semibold md:text-d2">{k.title}</h1>
      <p className="mt-2 max-w-[640px] px-1 text-t5 text-ink-2">{k.text}</p>

      {!ro && (
        <form onSubmit={create} className="panel mt-6 flex flex-col gap-4 p-6 md:flex-row md:items-end">
          <div className="flex-1">
            <Field label={k.name}>
              {(p) => <input {...p} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} className={`${inputCls} h-12`} />}
            </Field>
          </div>
          <button type="submit" disabled={busy || !name.trim()} className={btnPrimary}>
            {k.create}
          </button>
        </form>
      )}
      {err && (
        <p role="alert" className="mt-4 px-1 text-t5 text-danger">
          {err}
        </p>
      )}

      {created && (
        <section className="panel mt-6 p-6 shadow-[inset_0_0_0_2px_var(--accent)]" aria-live="polite">
          <p className="text-t4 font-semibold">{k.created}</p>
          <div className="mt-3 flex items-center gap-2 rounded-[var(--radius-inner)] bg-fill py-1 pr-1 pl-4">
            <code className="min-w-0 flex-1 font-mono text-t5 break-all">{created.secret}</code>
            <CopyButton value={created.secret} label={created.key.name} />
          </div>
          <p className="mt-4 text-t6 text-ink-2">{k.example}</p>
          <pre className="mt-1 overflow-x-auto rounded-[var(--radius-inner)] bg-fill p-4 font-mono text-t6">
            {`curl -H "Authorization: Bearer ${created.secret}" \\\n  ${origin}/api/partner/v1/orders?status=new`}
          </pre>
        </section>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2 lg:items-start">
        <section className="panel p-6" aria-labelledby="keys-list">
          <h2 id="keys-list" className="text-t3 font-semibold">
            {k.title}
          </h2>
          {data === null && <div role="status" aria-label={t.loading} className="mt-4 h-24 rounded-[var(--radius-inner)] bg-fill" />}
          {data === "error" && <LoadError onRetry={reload} />}
          {data && data !== "error" && data.keys.length === 0 && <p className="mt-4 text-t5 text-ink-2">{k.empty}</p>}
          {data && data !== "error" && data.keys.length > 0 && (
            <ul className="mt-2 divide-y divide-hairline">
              {data.keys.map((key) => (
                <li key={key.id} className="flex items-center gap-4 py-3">
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-t4 font-semibold ${key.revokedAt ? "text-ink-2 line-through" : ""}`}>{key.name}</span>
                    <span className="block truncate text-t6 text-ink-2">
                      <code className="font-mono">{key.prefix}…</code> ·{" "}
                      {key.revokedAt ? k.revoked : key.lastUsedAt ? k.lastUsed(formatDateTime(key.lastUsedAt)) : k.never}
                    </span>
                  </span>
                  {!key.revokedAt && !ro && (
                    <button type="button" onClick={() => revoke(key.id)} className="h-11 shrink-0 px-2 text-t5 text-danger">
                      {k.revoke}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel p-6" aria-labelledby="keys-log">
          <h2 id="keys-log" className="text-t3 font-semibold">
            {k.log}
          </h2>
          {data && data !== "error" && data.log.length === 0 && <p className="mt-4 text-t5 text-ink-2">{k.logEmpty}</p>}
          {data && data !== "error" && data.log.length > 0 && (
            <ul className="mt-2 divide-y divide-hairline font-mono text-t6">
              {data.log.slice(0, 30).map((l) => (
                <li key={l.id} className="flex items-center gap-3 py-2">
                  <span className={`w-10 shrink-0 font-semibold tabular-nums ${l.status >= 400 ? "text-danger" : ""}`}>{l.status}</span>
                  <span className="w-12 shrink-0">{l.method}</span>
                  <span className="min-w-0 flex-1 truncate">{l.path}</span>
                  <span className="shrink-0 font-sans text-ink-2">{formatDateTime(l.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
