"use client";

import { useState } from "react";
import type { ApiError } from "@/types";
import { sr } from "@/i18n/sr";
import { hasSupabase } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { GoogleIcon } from "@/components/ui/icons";
import { btnLarge, btnPrimary, btnSecondary } from "@/components/ui/button";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEMO_GOOGLE_EMAIL = "google.demo@example.com";

type Props = {
  /** Relativna putanja na koju vodi link iz mejla (i Google prijava). */
  next: string;
  /** Poziva se kad je prijava završena odmah (demo Google). */
  onSignedIn: () => void;
  /** Greška iz URL-a (`/login?error=link_expired`). */
  initialError?: string | null;
};

/**
 * Prijava: email → `POST /api/auth/magic-link` (naš mejl; u demo režimu link je u sandučetu `/api/dev/outbox`).
 * Ako server ne može da pošalje mejl (502), a Supabase postoji, pada nazad na `signInWithOtp`.
 * Google: Supabase OAuth preko `/auth/callback?next=…` (demo: trenutna demo prijava).
 */
export function LoginForm({ next, onSignedIn, initialError = null }: Props) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(initialError);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function send(address: string) {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: address, next }),
      });
      if (res.ok) return setSentTo(address);
      const body = (await res.json().catch(() => null)) as ApiError | null;
      if (body?.error === "invalid_email") return setFieldError(sr.checkout.invalidEmail);
      if (body?.error === "rate_limited") return setError(sr.checkout.rateLimited);
      if (body?.error === "email_failed" && hasSupabase) {
        const supabase = createClient();
        const { error: err } = supabase
          ? await supabase.auth.signInWithOtp({ email: address, options: { emailRedirectTo: redirectTo() } })
          : { error: new Error("no client") };
        if (!err) return setSentTo(address);
      }
      setError(sr.checkout.error);
    } catch {
      setError(sr.checkout.error);
    } finally {
      setBusy(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const address = email.trim();
    if (!EMAIL_RE.test(address)) {
      setFieldError(sr.checkout.invalidEmail);
      return;
    }
    setFieldError(null);
    void send(address);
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
        const res = await fetch("/api/dev-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: DEMO_GOOGLE_EMAIL }),
        });
        if (!res.ok) throw new Error(String(res.status));
        onSignedIn();
      }
    } catch {
      setError(sr.login.authError);
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <div>
        <h1 className="text-[36px] leading-[1.05] font-semibold tracking-[-0.02em]">{sr.login.sentTitle}</h1>
        <p className="mt-3 text-t4 text-ink-2">{sr.login.sentText(sentTo)}</p>
        {error && (
          <p role="alert" className="mt-4 text-t5 text-danger">
            {error}
          </p>
        )}
        {!hasSupabase && (
          <a href="/api/dev/outbox/latest" target="_blank" rel="noopener" className={`${btnPrimary} ${btnLarge} mt-6`}>
            {sr.login.demoOutbox}
          </a>
        )}
        <button
          type="button"
          onClick={() => void send(sentTo)}
          disabled={busy}
          className={`${btnSecondary} ${btnLarge} ${hasSupabase ? "mt-6" : "mt-3"}`}
        >
          {busy ? sr.login.sending : sr.login.resend}
        </button>
        <button
          type="button"
          onClick={() => setSentTo(null)}
          className="mt-2 flex h-11 w-full items-center justify-center text-t5 text-ink-2 hover:text-ink"
        >
          {sr.login.changeEmail}
        </button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-[36px] leading-[1.05] font-semibold tracking-[-0.02em]">{sr.login.title}</h1>
      <p className="mt-3 text-t4 text-ink-2">{sr.login.text}</p>

      {error && (
        <p role="alert" className="mt-4 text-t5 text-danger">
          {error}
        </p>
      )}

      <form onSubmit={submit} noValidate className="mt-6">
        <label htmlFor="login-email" className="mb-2 block text-t5 text-ink-2">
          {sr.checkout.emailLabel}
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldError) setFieldError(null);
          }}
          placeholder={sr.checkout.emailPlaceholder}
          aria-invalid={Boolean(fieldError)}
          aria-describedby={fieldError ? "login-email-error" : undefined}
          className={`h-14 w-full rounded-[var(--radius-inner)] bg-field px-4 text-t4 text-ink placeholder:text-ink-2 focus:outline-none focus-visible:outline-none ${
            fieldError ? "shadow-[inset_0_0_0_2px_var(--danger)]" : "focus:shadow-[inset_0_0_0_2px_var(--ink)]"
          }`}
        />
        {fieldError && (
          <p id="login-email-error" role="alert" className="mt-2 text-t5 text-danger">
            {fieldError}
          </p>
        )}
        <button type="submit" disabled={busy} className={`${btnPrimary} ${btnLarge} mt-6`}>
          {busy ? sr.login.sending : sr.login.send}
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

      {!hasSupabase && <p className="mt-4 text-center text-t5 text-ink-2">{sr.login.demoNote}</p>}
    </div>
  );
}
