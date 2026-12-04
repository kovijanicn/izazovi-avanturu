"use client";

import { useState } from "react";
import { sr } from "@/i18n/sr";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { GoogleIcon } from "@/components/ui/icons";
import { btnLarge, btnPrimary, btnSecondary } from "@/components/ui/button";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEMO_GOOGLE_EMAIL = "google.demo@example.com";

type Props = {
  /** Relativna putanja na koju se vraća posle prijave (Supabase callback `next`). */
  next: string;
  /** Poziva se kad je prijava završena odmah (lokalni demo). */
  onSignedIn: () => void;
  /** U checkout sheet-u: bez sopstvenog naslova (sheet ga već ima). */
  compact?: boolean;
};

/**
 * Korak prijave: email (magic link) + Google.
 * Sa Supabase-om šalje magic link / OAuth preko `/auth/callback?next=…`;
 * bez njega (lokalni demo) koristi `POST /api/dev-login`.
 */
export function LoginForm({ next, onSignedIn, compact = false }: Props) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function demoLogin(address: string) {
    const res = await fetch("/api/dev-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: address }),
    });
    if (!res.ok) throw new Error(String(res.status));
    onSignedIn();
  }

  async function submitEmail(e: React.FormEvent) {
    e.preventDefault();
    const address = email.trim();
    if (!EMAIL_RE.test(address)) {
      setError(sr.checkout.invalidEmail);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const supabase = hasSupabase ? createClient() : null;
      if (supabase) {
        const { error: err } = await supabase.auth.signInWithOtp({
          email: address,
          options: { emailRedirectTo: redirectTo() },
        });
        if (err) throw err;
        setSentTo(address);
      } else {
        await demoLogin(address);
      }
    } catch {
      setError(sr.checkout.error);
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setError(null);
    setBusy(true);
    try {
      const supabase = hasSupabase ? createClient() : null;
      if (supabase) {
        const { error: err } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: redirectTo() },
        });
        if (err) throw err;
      } else {
        await demoLogin(DEMO_GOOGLE_EMAIL);
      }
    } catch {
      setError(sr.checkout.error);
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <div>
        <h2 className="text-t3 font-semibold">{sr.checkout.checkEmailTitle}</h2>
        <p className="mt-2 text-t5 text-ink-2">{sr.checkout.checkEmailText(sentTo)}</p>
        <button type="button" onClick={() => setSentTo(null)} className={`${btnSecondary} ${btnLarge} mt-6`}>
          {sr.checkout.changeEmail}
        </button>
      </div>
    );
  }

  return (
    <div>
      {compact ? (
        <p className="text-t5 text-ink-2">{sr.checkout.loginText}</p>
      ) : (
        <>
          <h1 className="text-t2 font-semibold">{sr.checkout.loginTitle}</h1>
          <p className="mt-2 text-t5 text-ink-2">{sr.checkout.loginText}</p>
        </>
      )}

      <form onSubmit={submitEmail} noValidate className="mt-6">
        <label htmlFor="checkout-email" className="mb-2 block text-t5 text-ink-2">
          {sr.checkout.emailLabel}
        </label>
        <input
          id="checkout-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={sr.checkout.emailPlaceholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "checkout-email-error" : undefined}
          className={`h-14 w-full rounded-[var(--radius-inner)] bg-fill px-4 light:bg-bg text-t4 text-ink placeholder:text-ink-2 focus:outline-none focus-visible:outline-none ${
            error ? "shadow-[inset_0_0_0_2px_var(--danger)]" : "focus:shadow-[inset_0_0_0_2px_var(--ink)]"
          }`}
        />
        {error && (
          <p id="checkout-email-error" role="alert" className="mt-2 text-t5 text-danger">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={`${btnPrimary} ${btnLarge} mt-6`}>
          {busy ? sr.checkout.loading : sr.checkout.continueEmail}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3 text-t6 text-ink-2" aria-hidden>
        <span className="h-px flex-1 bg-hairline" />
        {sr.checkout.or}
        <span className="h-px flex-1 bg-hairline" />
      </div>

      <button type="button" onClick={google} disabled={busy} className={`${btnSecondary} ${btnLarge}`}>
        <GoogleIcon className="size-5" />
        {sr.checkout.google}
      </button>

      {!hasSupabase && <p className="mt-4 text-center text-t6 text-ink-2">{sr.checkout.demoNote}</p>}
    </div>
  );
}
