"use client";

import { useEffect, useState } from "react";
import type { MerchPartnerSettingsInput, MerchPartnerSettingsResponse, MerchPartnerSettingsView, MerchPaymentMethod } from "@/types";
import { MERCH_PAYMENT_METHODS } from "@/types";
import { partner as t, merch } from "@/i18n/sr-merch";
import { btnPrimary, btnSecondary } from "@/components/ui/button";
import { useToast } from "@/components/ui/Toast";
import { AdminPanel, Field, inputCls } from "@/components/admin/ui";
import { CopyButton } from "@/components/merch/CopyButton";
import { ApiFail, api, useLoad } from "./api";
import { LoadError, usePartnerStatus } from "./PartnerShell";

const s = t.settings;
type Form = Record<string, string>;

const rsd = (c: number | null) => (c === null ? "" : String(c / 100));
const cents = (v: string) => Math.round(Number(v.replace(/\s/g, "").replace(",", ".")) * 100);

function toForm(v: MerchPartnerSettingsView): Form {
  return {
    name: v.company.name,
    pib: v.company.pib,
    mb: v.company.mb,
    address: v.company.address,
    email: v.company.email,
    phone: v.company.phone,
    recipient: v.bankDraft?.recipient ?? "",
    account: v.bankDraft?.account ?? "",
    bankName: v.bankDraft?.bankName ?? "",
    deliveryPrice: rsd(v.delivery.priceCents),
    freeOver: rsd(v.delivery.freeOverCents),
    daysMin: String(v.delivery.daysMin),
    daysMax: String(v.delivery.daysMax),
    courier: v.delivery.courier,
    prodMin: String(v.production.daysMin),
    prodMax: String(v.production.daysMax),
    returnsSummary: v.returnsSummary,
    termsText: v.termsText,
    notifyEmail: v.notifications.email ?? "",
    telegramChat: v.notifications.telegramChatId ?? "",
    telegramToken: "",
    webhookUrl: v.webhook.url ?? "",
  };
}

/** Podešavanja partnera: firma, plaćanje, isporuka, uslovi, obaveštenja (mejl, Telegram), webhook. */
export function PartnerSettings() {
  const status = usePartnerStatus();
  const toast = useToast();
  const ro = !status.writable;
  const [resp, setResp, reload] = useLoad<MerchPartnerSettingsResponse>("/api/partner/settings");
  const data = resp && resp !== "error" ? resp.settings : resp;
  const [f, setF] = useState<Form | null>(null);
  const [methods, setMethods] = useState<MerchPaymentMethod[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data && data !== "error") {
      setF(toForm(data));
      setMethods(data.paymentMethods);
    }
  }, [data]);

  if (data === null || (data !== "error" && !f)) return <div role="status" aria-label={t.loading} className="panel h-96" />;
  if (data === "error") return <LoadError onRetry={reload} />;
  const form = f!;
  const view = data;

  async function submit(input: MerchPartnerSettingsInput) {
    setErrors({});
    setBanner(null);
    setSaving(true);
    try {
      const res = await api<MerchPartnerSettingsResponse>("/api/partner/settings", { method: "PUT", body: input });
      setResp(res);
      if (res.webhookSecret) setSecret(res.webhookSecret);
      toast.show({ title: t.saved });
    } catch (x) {
      if (x instanceof ApiFail && x.body.issues?.length) {
        const map: Record<string, string> = {};
        for (const i of x.body.issues) map[i.path.split(".").slice(-1)[0] || i.path] ??= i.message;
        // putanje: company.pib → pib, delivery.priceCents → priceCents …
        setErrors(map);
        setBanner(t.invalid);
      } else setBanner(t.error);
    }
    setSaving(false);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (ro) return;
    const bankFilled = form.recipient.trim() || form.account.trim();
    submit({
      company: { name: form.name, pib: form.pib, mb: form.mb, address: form.address, email: form.email, phone: form.phone },
      paymentMethods: methods,
      bank: bankFilled ? { recipient: form.recipient, account: form.account, bankName: form.bankName } : null,
      delivery: {
        priceCents: cents(form.deliveryPrice || "0"),
        freeOverCents: form.freeOver.trim() ? cents(form.freeOver) : null,
        daysMin: Number(form.daysMin),
        daysMax: Number(form.daysMax),
        courier: form.courier,
      },
      production: { daysMin: Number(form.prodMin), daysMax: Number(form.prodMax) },
      returnsSummary: form.returnsSummary,
      termsText: form.termsText,
      notifications: {
        email: form.notifyEmail.trim() || null,
        telegramChatId: form.telegramChat.trim() || null,
        ...(form.telegramToken.trim() ? { telegramBotToken: form.telegramToken.trim() } : {}),
      },
      webhook: { url: form.webhookUrl.trim() || null },
    });
  }

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...form, [k]: e.target.value });
  const err = (...keys: string[]) => keys.map((k) => errors[k]).find(Boolean);
  const inp = (k: string, label: string, errKeys: string[] = [k], extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={label} error={err(...errKeys)}>
      {(p) => <input {...p} {...extra} value={form[k]} onChange={set(k)} disabled={ro} className={`${inputCls} h-12`} />}
    </Field>
  );

  return (
    <form onSubmit={save} noValidate>
      <h1 className="px-1 text-t2 font-semibold md:text-d2">{t.nav.settings}</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-6">
          <AdminPanel title={s.company}>
            {inp("name", s.companyName)}
            <div className="grid grid-cols-2 gap-4">
              {inp("pib", s.pib, ["pib"], { inputMode: "numeric" })}
              {inp("mb", s.mb, ["mb"], { inputMode: "numeric" })}
            </div>
            {inp("address", s.address)}
            <div className="grid gap-4 md:grid-cols-2">
              {inp("email", s.email, ["email"], { type: "email" })}
              {inp("phone", s.phone, ["phone"], { type: "tel" })}
            </div>
          </AdminPanel>

          <AdminPanel title={s.payments}>
            <fieldset disabled={ro} className="space-y-2">
              <legend className="sr-only">{s.payments}</legend>
              {MERCH_PAYMENT_METHODS.map((m) => (
                <label key={m} className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
                  <input
                    type="checkbox"
                    checked={methods.includes(m)}
                    onChange={(e) => setMethods(e.target.checked ? [...methods, m] : methods.filter((x) => x !== m))}
                    className="mt-0.5 size-5 shrink-0 accent-[var(--ink)]"
                  />
                  <span>
                    <span className="block text-t4">{merch.checkout.methods[m].label}</span>
                    <span className="block text-t6 text-ink-2">{merch.checkout.methods[m].hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            {err("paymentMethods") && <p className="text-t5 text-danger">{err("paymentMethods")}</p>}
            <h3 className="pt-2 text-t4 font-semibold">{s.bank}</h3>
            {inp("recipient", s.bankRecipient)}
            <div className="grid gap-4 md:grid-cols-2">
              {inp("account", s.bankAccount, ["account"], { className: "font-mono" })}
              {inp("bankName", s.bankName)}
            </div>
          </AdminPanel>

          <AdminPanel title={s.delivery}>
            <div className="grid grid-cols-2 gap-4">
              {inp("deliveryPrice", s.deliveryPrice, ["priceCents"], { inputMode: "decimal" })}
              {inp("freeOver", s.freeOver, ["freeOverCents"], { inputMode: "decimal" })}
              {inp("daysMin", s.daysMin, ["daysMin"], { inputMode: "numeric" })}
              {inp("daysMax", s.daysMax, ["daysMax"], { inputMode: "numeric" })}
            </div>
            {inp("courier", s.courier)}
            <div className="grid grid-cols-2 gap-4">
              {inp("prodMin", `${s.production}: od`, ["production"], { inputMode: "numeric" })}
              {inp("prodMax", "do", ["production"], { inputMode: "numeric" })}
            </div>
          </AdminPanel>
        </div>

        <div className="space-y-6">
          <AdminPanel title={s.terms}>
            <Field label={s.returnsSummary} error={err("returnsSummary")}>
              {(p) => <textarea {...p} rows={2} value={form.returnsSummary} onChange={set("returnsSummary")} disabled={ro} className={`${inputCls} py-3`} />}
            </Field>
            <Field label={s.termsText} error={err("termsText")}>
              {(p) => <textarea {...p} rows={10} value={form.termsText} onChange={set("termsText")} disabled={ro} className={`${inputCls} py-3 text-t5`} />}
            </Field>
          </AdminPanel>

          <AdminPanel title={s.notifications}>
            {inp("notifyEmail", s.notifyEmail, ["email"], { type: "email" })}
            <div className="grid gap-4 md:grid-cols-2">
              <Field label={s.telegramToken} error={err("telegramBotToken")}>
                {(p) => (
                  <>
                    <input {...p} type="password" autoComplete="off" value={form.telegramToken} onChange={set("telegramToken")} disabled={ro} className={`${inputCls} h-12 font-mono text-t6`} />
                    {view.notifications.telegramTokenSet && <p className="mt-2 text-t6 text-ink-2">{s.telegramTokenSet}</p>}
                  </>
                )}
              </Field>
              {inp("telegramChat", s.telegramChat, ["telegramChatId"])}
            </div>
            {view.notifications.telegramTokenSet && !ro && (
              <button type="button" onClick={() => submit({ notifications: { telegramBotToken: null } })} className="h-11 text-t5 text-ink-2 underline underline-offset-2 hover:text-ink">
                {s.clearToken}
              </button>
            )}
          </AdminPanel>

          <AdminPanel title={s.webhook}>
            {inp("webhookUrl", s.webhookUrl, ["url"], { type: "url", inputMode: "url", placeholder: "https://" })}
            <p className="text-t5 text-ink-2">{view.webhook.secretSet ? s.webhookSecretSet : s.webhookSecretMissing}</p>
            {secret && (
              <div className="rounded-[var(--radius-inner)] bg-fill p-4">
                <p className="text-t5">{s.secretOnce}</p>
                <div className="mt-2 flex items-center gap-2">
                  <code className="min-w-0 flex-1 text-t6 break-all">{secret}</code>
                  <CopyButton value={secret} label={s.webhook} />
                </div>
              </div>
            )}
            {!ro && (
              <button type="button" onClick={() => submit({ webhook: { rotateSecret: true } })} className={`${btnSecondary} h-11 px-4 text-t5`}>
                {s.rotateSecret}
              </button>
            )}
            <p className="text-t6 text-ink-2">{s.docs}</p>
          </AdminPanel>
        </div>
      </div>

      {banner && (
        <p role="alert" className="panel mt-6 p-4 text-t5 text-danger">
          {banner}
        </p>
      )}
      {!ro && (
        <div className="bar shadow-[inset_0_0_0_1px_var(--hairline)] sticky bottom-[calc(var(--safe-bottom)+16px)] z-30 mt-6 flex items-center justify-end gap-4 rounded-[var(--radius-control)] p-2 pl-6">
          <button type="submit" disabled={saving} className={btnPrimary}>
            {saving ? t.saving : t.save}
          </button>
        </div>
      )}
    </form>
  );
}
