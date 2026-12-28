"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MerchOrderCreated, MerchPaymentMethod, MerchQuote } from "@/types";
import { merch } from "@/i18n/sr-merch";
import { formatPrice } from "@/lib/pricing";
import { btnPrimary, btnSecondary } from "@/components/ui/button";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { Field, inputCls } from "@/components/admin/ui";
import { cart, useCart } from "./cart";
import { BagIcon } from "./icons";
import { Summary } from "./Summary";
import { useQuote } from "./useQuote";

const t = merch.checkout;
const rsd = (v: number) => formatPrice(v, "RSD");

type Form = { name: string; phone: string; email: string; address: string; city: string; postalCode: string; note: string };
type ErrKey = keyof typeof t.errors;
const EMPTY: Form = { name: "", phone: "", email: "", address: "", city: "", postalCode: "", note: "" };
const ORDER: ErrKey[] = ["name", "phone", "email", "address", "city", "postalCode", "terms"];

/** Ista pravila kao `customerSchema` na serveru (server je konačna provera). */
function validate(f: Form, terms: boolean): Partial<Record<ErrKey, string>> {
  const e: Partial<Record<ErrKey, string>> = {};
  if (f.name.trim().split(/\s+/).filter(Boolean).length < 2 || f.name.trim().length < 3) e.name = t.errors.name;
  const digits = f.phone.replace(/\D/g, "").length;
  if (!/^\+?[0-9 ()/-]+$/.test(f.phone.trim()) || digits < 8 || digits > 15) e.phone = t.errors.phone;
  if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = t.errors.email;
  if (f.address.trim().length < 3) e.address = t.errors.address;
  if (f.city.trim().length < 2) e.city = t.errors.city;
  if (!/^\d{5}$/.test(f.postalCode.trim())) e.postalCode = t.errors.postalCode;
  if (!terms) e.terms = t.errors.terms;
  return e;
}

/** Porudžbina na jednoj stranici, bez naloga: kontakt, adresa, plaćanje partneru, uslovi, rezime. */
export function CheckoutForm() {
  const router = useRouter();
  const lines = useCart();
  const [retry, setRetry] = useState(0);
  const [state, setQuote] = useQuote(lines, retry);
  const [form, setForm] = useState<Form>(EMPTY);
  const [method, setMethod] = useState<MerchPaymentMethod | null>(null);
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<ErrKey, string>>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const website = useRef<HTMLInputElement>(null);

  if (lines === null || (lines.length > 0 && state.status === "loading")) {
    return (
      <div role="status" aria-label={merch.cart.checking} className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="h-[520px] rounded-[var(--radius-panel)] bg-field" />
        <div className="h-72 rounded-[var(--radius-panel)] bg-field" />
      </div>
    );
  }
  if (lines.length === 0) {
    return (
      <div className="mx-auto mt-16 max-w-sm text-center">
        <BagIcon className="mx-auto size-8 text-ink-2" />
        <p className="mt-4 text-t4">{t.emptyCart}</p>
        <Link href="/merch" className={`${btnSecondary} mt-6`}>
          {merch.cart.emptyCta}
        </Link>
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div className="panel mt-8 p-6">
        <p role="alert" className="text-t4">
          {merch.cart.error}
        </p>
        <button type="button" onClick={() => setRetry((n) => n + 1)} className={`${btnSecondary} mt-4`}>
          {merch.cart.retry}
        </button>
      </div>
    );
  }
  if (state.status !== "ok") return null;
  const quote: MerchQuote = state.quote;
  const partner = quote.partner;
  const methods = partner.paymentMethods;
  const selected: MerchPaymentMethod = method && methods.includes(method) ? method : methods.includes("cod") ? "cod" : methods[0];

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k as ErrKey]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const focusFirst = (errs: Partial<Record<ErrKey, string>>) => {
    const first = ORDER.find((k) => errs[k]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    setBanner(null);
    const errs = validate(form, terms);
    setErrors(errs);
    if (Object.keys(errs).length) {
      focusFirst(errs);
      return;
    }
    if (!quote.ok) {
      setBanner(merch.cart.fixIssues);
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/merch/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: lines,
          customer: { ...form, email: form.email.trim() || null, note: form.note.trim() || null },
          paymentMethod: selected,
          acceptTerms: true,
          expectedTotalCents: quote.totalCents,
          website: website.current?.value || undefined,
        }),
      });
      if (res.status === 201) {
        const created = (await res.json()) as MerchOrderCreated;
        cart.clear();
        router.replace(`${created.statusPath}&nova=1`);
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { error?: string; quote?: MerchQuote; issues?: { path: string }[] };
      if (res.status === 409 && body.quote) {
        setQuote(body.quote);
        setBanner(t.cartChanged);
      } else if (res.status === 422) {
        setBanner(t.methodUnavailable);
        setRetry((n) => n + 1);
      } else if (res.status === 429) {
        setBanner(t.rateLimited);
      } else if (res.status === 400 && body.issues?.length) {
        const errs2: Partial<Record<ErrKey, string>> = {};
        for (const i of body.issues) {
          const k = i.path.split(".").pop() as ErrKey;
          if (k in t.errors) errs2[k] = t.errors[k];
        }
        setErrors(errs2);
        setBanner(t.invalid);
        focusFirst(errs2);
      } else {
        setBanner(t.error);
      }
    } catch {
      setBanner(t.error);
    }
    setSending(false);
  }

  const text = (k: Exclude<keyof Form, "note">, label: string, props: React.InputHTMLAttributes<HTMLInputElement>, hint?: string) => (
    <Field label={label} error={errors[k]}>
      {(p) => (
        <>
          <input {...p} {...props} name={k} value={form[k]} onChange={set(k)} className={`${inputCls} h-14`} />
          {hint && !errors[k] && <p className="mt-2 text-t5 text-ink-2">{hint}</p>}
        </>
      )}
    </Field>
  );

  const submitBtn = (
    <button type="submit" disabled={sending} className={`${btnPrimary} h-14 w-full`}>
      {sending ? t.submitting : `${t.submit} · ${rsd(quote.totalCents)}`}
    </button>
  );

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="mt-6 grid gap-12 md:mt-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-16">
      <div className="space-y-12">
        {/* Telefon: ukupno odmah vidljivo (rezime je na dnu forme). */}
        <Link href="/merch/korpa" className="flex h-14 items-center justify-between gap-4 rounded-[var(--radius-inner)] px-4 shadow-[inset_0_0_0_1px_var(--hairline)] lg:hidden">
          <span className="text-t5 text-ink-2">
            {merch.cart.title} · {quote.lines.reduce((n, l) => n + l.quantity, 0)} kom.
          </span>
          <span className="text-t4 font-semibold tabular-nums">{rsd(quote.totalCents)}</span>
        </Link>
        <section className="panel" aria-labelledby="co-contact">
          <h2 id="co-contact" className="mb-5 text-t3 font-semibold md:text-d3">
            {t.contact}
          </h2>
          <div className="space-y-4">
            {text("name", t.name, { autoComplete: "name", autoCapitalize: "words", required: true })}
            <div className="grid gap-4 md:grid-cols-2">
              {text("phone", t.phone, { type: "tel", autoComplete: "tel", inputMode: "tel", required: true }, t.phoneHint)}
              {text("email", t.email, { type: "email", autoComplete: "email", inputMode: "email", spellCheck: false }, t.emailHint)}
            </div>
          </div>
        </section>

        <section className="panel" aria-labelledby="co-address">
          <h2 id="co-address" className="mb-5 text-t3 font-semibold md:text-d3">
            {t.address}
          </h2>
          <div className="space-y-4">
            {text("address", t.street, { autoComplete: "street-address", required: true })}
            <div className="grid grid-cols-[minmax(0,1fr)_128px] gap-4 md:grid-cols-[minmax(0,1fr)_180px]">
              {text("city", t.city, { autoComplete: "address-level2", required: true })}
              {text("postalCode", t.postalCode, { autoComplete: "postal-code", inputMode: "numeric", maxLength: 5, required: true })}
            </div>
            <Field label={t.note}>
              {(p) => (
                <textarea
                  {...p}
                  name="note"
                  rows={3}
                  maxLength={500}
                  value={form.note}
                  onChange={set("note")}
                  placeholder={t.notePlaceholder}
                  className={`${inputCls} resize-none py-3`}
                />
              )}
            </Field>
          </div>
        </section>

        <fieldset className="panel">
          <legend className="float-left mb-5 w-full text-t3 font-semibold md:text-d3">{t.payment}</legend>
          <div className="clear-both space-y-3">
            {methods.map((m) => {
              const on = selected === m;
              return (
                <label
                  key={m}
                  className={`flex cursor-pointer gap-4 rounded-[var(--radius-inner)] p-4 transition-shadow ${
                    on ? "shadow-[inset_0_0_0_2px_var(--ink)]" : "shadow-[inset_0_0_0_1px_var(--hairline)] hover:bg-field"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={m}
                    checked={on}
                    onChange={() => setMethod(m)}
                    className="mt-0.5 size-5 shrink-0 accent-[var(--ink)]"
                  />
                  <span>
                    <span className="block text-t4 font-semibold">{t.methods[m].label}</span>
                    <span className="mt-1 block text-t5 text-ink-2">{t.methods[m].hint}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Zamka za botove: ljudi je ne vide. */}
        <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
          <label>
            Website
            <input ref={website} type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      </div>

      <aside className="panel buy-panel p-6 lg:sticky lg:top-8">
        <section aria-labelledby="co-summary">
          <h2 id="co-summary" className="mb-5 text-t3 font-semibold max-lg:md:text-d3">
            {t.summary}
          </h2>
          <ul className="mb-6 space-y-3">
            {quote.lines
              .filter((l) => l.quantity > 0)
              .map((l) => (
                <li key={l.variantId} className="flex items-center gap-3">
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-[12px] bg-fill">
                    {l.imageUrl && <Image src={l.imageUrl} alt="" fill sizes="56px" className="object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-t5 font-semibold">{l.name}</span>
                    <span className="block text-t5 text-ink-2">
                      {[l.colorLabel, l.size, `${l.quantity} kom.`].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="shrink-0 text-t5 tabular-nums">{rsd(l.lineTotalCents)}</span>
                </li>
              ))}
          </ul>
          <Summary quote={quote} />
          <Link href="/merch/korpa" className="mt-4 inline-flex h-11 items-center gap-1 text-t5 text-ink-2 hover:text-ink">
            <ChevronLeftIcon className="size-4" />
            {t.back}
          </Link>
        </section>

        <section className="mt-6 border-t border-hairline pt-6">
          <label className="flex cursor-pointer gap-3">
            <input
              type="checkbox"
              name="terms"
              checked={terms}
              onChange={(e) => {
                setTerms(e.target.checked);
                if (errors.terms) setErrors((x) => ({ ...x, terms: undefined }));
              }}
              aria-invalid={Boolean(errors.terms)}
              aria-describedby={errors.terms ? "co-terms-err" : undefined}
              className="size-6 shrink-0 accent-[var(--ink)]"
            />
            <span className="text-t5">
              {t.terms(partner.company.name)}{" · "}
              <Link href="/merch/uslovi" target="_blank" className="underline underline-offset-2">
                {t.termsLink}
              </Link>
            </span>
          </label>
          {errors.terms && (
            <p id="co-terms-err" role="alert" className="mt-2 text-t5 text-danger">
              {errors.terms}
            </p>
          )}
          {banner && (
            <p role="alert" className="mt-4 rounded-[var(--radius-inner)] bg-danger/10 p-4 text-t5 text-danger">
              {banner}
            </p>
          )}
          <div className="mt-6">{submitBtn}</div>
          <p className="mt-4 text-t5 text-ink-2">{t.sellerNote(partner.company.name)}</p>
          <p className="mt-1 text-t5 text-ink-2">
            {t.privacy}{" "}
            <Link href="/privatnost" className="underline underline-offset-2">
              {t.privacyLink}
            </Link>
          </p>
        </section>
      </aside>
    </form>
  );
}
