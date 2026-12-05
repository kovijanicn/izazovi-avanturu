"use client";

import { useEffect, useState } from "react";
import type { ApiError, MeResponse } from "@/types";
import { sr } from "@/i18n/sr";
import { btnLarge, btnSecondary } from "@/components/ui/button";

const inputClass =
  "h-14 w-full rounded-[var(--radius-inner)] bg-fill px-4 text-t4 text-ink placeholder:text-ink-2 focus:outline-none focus-visible:outline-none focus:shadow-[inset_0_0_0_2px_var(--ink)] light:bg-bg";

/**
 * Test nalog (samo demo režim, `GET /api/me` → `demo: true`): `POST /api/dev/test-login`.
 * Tiha sekundarna sekcija ispod prijave mejlom; primarna radnja stranice ostaje „Pošalji link".
 */
export function TestLoginForm({ next }: { next: string }) {
  const [demo, setDemo] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<MeResponse>) : null))
      .then((me) => alive && setDemo(Boolean(me?.demo)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!demo) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/dev/test-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        // Pun prelazak, da server komponente pročitaju nove kolačiće.
        window.location.assign(next);
        return;
      }
      const body = (await res.json().catch(() => null)) as ApiError | null;
      setError(
        body?.error === "invalid_credentials"
          ? sr.login.testWrong
          : body?.error === "rate_limited"
            ? sr.checkout.rateLimited
            : sr.login.authError,
      );
    } catch {
      setError(sr.login.authError);
    }
    setBusy(false);
  }

  return (
    <section aria-labelledby="test-login-title" className="mt-8 border-t border-hairline pt-6">
      <h2 id="test-login-title" className="text-t5 font-semibold">
        {sr.login.testTitle}
      </h2>
      <p className="mt-1 text-t6 text-ink-2">{sr.login.testText}</p>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <div>
          <label htmlFor="test-username" className="mb-2 block text-t5 text-ink-2">
            {sr.login.testUsername}
          </label>
          <input
            id="test-username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="test-password" className="mb-2 block text-t5 text-ink-2">
            {sr.login.testPassword}
          </label>
          <input
            id="test-password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "test-login-error" : undefined}
            className={inputClass}
          />
        </div>
        {error && (
          <p id="test-login-error" role="alert" className="text-t5 text-danger">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={`${btnSecondary} ${btnLarge} mt-3`}>
          {busy ? sr.login.testBusy : sr.login.testSubmit}
        </button>
      </form>
    </section>
  );
}
