"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { CheckoutQuote, DiscountCodeStatus } from "@/types";
import { sr } from "@/i18n/sr";
import { btnSecondary } from "@/components/ui/button";

/** Kod koji ide u POST /api/checkout (`null` = bez koda) i ponuda sa servera za prikaz cene. */
export type DiscountState = { code: string; quote: CheckoutQuote } | null;

const OK: DiscountCodeStatus[] = ["applied", "provider"];

/**
 * Sklopljen link „Imaš kod?" → polje + „Primeni". Cena se proverava na serveru (`POST /api/checkout/quote`).
 * `initialCode` (npr. iz `?code=`) se proverava odmah.
 */
export function DiscountField({
  slug,
  initialCode,
  onChange,
  disabled,
}: {
  slug: string;
  initialCode: string | null;
  onChange: (state: DiscountState) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(Boolean(initialCode));
  const [code, setCode] = useState(initialCode ?? "");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<DiscountCodeStatus | "error" | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  const apply = useCallback(
    async (raw: string) => {
      const value = raw.trim().toUpperCase();
      if (!value) return;
      setBusy(true);
      try {
        const res = await fetch("/api/checkout/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug, code: value }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const quote = (await res.json()) as CheckoutQuote;
        setStatus(quote.codeStatus);
        onChange(OK.includes(quote.codeStatus) ? { code: value, quote } : null);
      } catch {
        setStatus("error");
        onChange(null);
      } finally {
        setBusy(false);
      }
    },
    [slug, onChange],
  );

  // Kod iz linka (?code=) proverava se jednom, odmah.
  const checkedInitial = useRef(false);
  useEffect(() => {
    if (initialCode && !checkedInitial.current) {
      checkedInitial.current = true;
      void apply(initialCode);
    }
  }, [initialCode, apply]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          window.setTimeout(() => inputRef.current?.focus(), 0);
        }}
        className="mt-2 flex h-11 items-center text-t5 text-ink-2 underline-offset-4 transition-colors hover:text-ink hover:underline"
      >
        {sr.checkout.discountToggle}
      </button>
    );
  }

  const ok = status === "applied" || status === "provider";
  const message = status === "error" ? sr.checkout.error : status ? sr.checkout.discountStatus[status] : null;

  return (
    <div className="mt-4">
      <label htmlFor={id} className="mb-2 block text-t5 text-ink-2">
        {sr.checkout.discountLabel}
      </label>
      <div className="flex gap-2">
        <input
          ref={inputRef}
          id={id}
          name="code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={code}
          disabled={disabled}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            if (status) {
              setStatus(null);
              onChange(null);
            }
          }}
          onKeyDown={(e) => {
            // Enter u polju za kod primenjuje kod, ne šalje celu formu na plaćanje.
            if (e.key === "Enter") {
              e.preventDefault();
              void apply(code);
            }
          }}
          placeholder={sr.checkout.discountPlaceholder}
          aria-invalid={Boolean(status && !ok)}
          aria-describedby={message ? `${id}-msg` : undefined}
          className={`h-12 min-w-0 flex-1 rounded-[var(--radius-inner)] bg-fill px-4 text-t4 text-ink uppercase placeholder:text-ink-2 placeholder:normal-case focus:outline-none focus-visible:outline-none light:bg-bg ${
            status && !ok ? "shadow-[inset_0_0_0_2px_var(--danger)]" : "focus:shadow-[inset_0_0_0_2px_var(--ink)]"
          }`}
        />
        {ok ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setCode("");
              setStatus(null);
              onChange(null);
              inputRef.current?.focus();
            }}
            className={btnSecondary}
          >
            {sr.checkout.discountRemove}
          </button>
        ) : (
          <button
            type="button"
            disabled={busy || disabled || !code.trim()}
            onClick={() => void apply(code)}
            className={btnSecondary}
          >
            {busy ? sr.checkout.discountChecking : sr.checkout.discountApply}
          </button>
        )}
      </div>
      {message && (
        <p
          id={`${id}-msg`}
          role={ok ? "status" : "alert"}
          className={`mt-2 text-t5 ${ok ? "text-ink-2" : "text-danger"}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
