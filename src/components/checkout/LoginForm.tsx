"use client";

import { useState } from "react";
import { sr } from "@/i18n/sr";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { GoogleIcon } from "@/components/ui/icons";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEMO_GOOGLE_EMAIL = "google.demo@example.com";

type Props = {
  /** Relativna putanja na koju se vraća posle prijave (Supabase callback `next`). */
  next: string;
  /** Poziva se kad je prijava završena odmah (lokalni demo). */
  onSignedIn: () => void;
};

/**
 * Korak prijave: email (magic link) + Google.
 * Sa Supabase-om šalje magic link / OAuth preko `/auth/callback?next=…`;
 * bez njega (lokalni demo) koristi `POST /api/dev-login`.
 */
export function LoginForm({ next, onSignedIn }: Props) {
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
        <h2 className="text-[22px] font-semibold title-tight">{sr.checkout.checkEmailTitle}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-white/70">{sr.checkout.checkEmailText(sentTo)}</p>
        <button
          type="button"
          onClick={() => setSentTo(null)}
          className="mt-6 h-12 w-full rounded-[var(--radius-button)] bg-white/10 text-[15px] font-medium transition-colors hover:bg-white/15"
        >
          {sr.checkout.changeEmail}
        </button>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-[22px] font-semibold title-tight">{sr.checkout.loginTitle}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-white/70">{sr.checkout.loginText}</p>

      <form onSubmit={submitEmail} noValidate className="mt-6 space-y-3">
        <label htmlFor="checkout-email" className="sr-only">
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
          className="h-12 w-full rounded-[var(--radius-button)] border border-white/15 bg-white/[0.06] px-4 text-[16px] text-white placeholder:text-white/35 focus:border-white/40 focus:outline-none"
        />
        {error && (
          <p id="checkout-email-error" role="alert" className="text-[13px] text-[#ff9a8a]">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="h-12 w-full rounded-[var(--radius-button)] bg-accent text-[15px] font-semibold text-black transition-colors hover:bg-accent-hover active:bg-accent-pressed disabled:opacity-60"
        >
          {busy ? sr.checkout.loading : sr.checkout.continueEmail}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3 text-[12px] text-white/40" aria-hidden>
        <span className="h-px flex-1 bg-white/10" />
        {sr.checkout.or}
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <button
        type="button"
        onClick={google}
        disabled={busy}
        className="flex h-12 w-full items-center justify-center gap-2.5 rounded-[var(--radius-button)] bg-white text-[15px] font-medium text-black transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        <GoogleIcon className="size-5" />
        {sr.checkout.google}
      </button>

      {!hasSupabase && <p className="mt-4 text-center text-[12px] text-white/40">{sr.checkout.demoNote}</p>}
    </div>
  );
}
