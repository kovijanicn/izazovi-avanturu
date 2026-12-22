"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { MerchOrder, MerchOrderStatus, MerchOrderUpdate } from "@/types";
import { partner as t, merch } from "@/i18n/sr-merch";
import { STATUS_TRANSITIONS, isFinal, requiresTracking } from "@/lib/merch/status";
import { formatPrice } from "@/lib/pricing";
import { formatDateTime } from "@/components/ui/format";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { btnPrimary, btnSecondary } from "@/components/ui/button";
import { useToast } from "@/components/ui/Toast";
import { Field, inputCls } from "@/components/admin/ui";
import { PhoneIcon } from "@/components/merch/icons";
import { ApiFail, api, useLoad } from "./api";
import { LoadError, StatusPill, usePartnerStatus } from "./PartnerShell";

const o = t.order;
const rsd = (v: number) => formatPrice(v, "RSD");

/** Porudžbina u konzoli: kupac, stavke, promena statusa (dozvoljeni prelazi), pošiljka, link za plaćanje, istorija. */
export function PartnerOrderDetail({ id }: { id: string }) {
  const status = usePartnerStatus();
  const toast = useToast();
  const [order, setOrder, reload] = useLoad<MerchOrder>(`/api/partner/orders/${id}`);
  const [next, setNext] = useState<MerchOrderStatus | "">("");
  const [tracking, setTracking] = useState("");
  const [courier, setCourier] = useState("");
  const [payLink, setPayLink] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<{ field?: "tracking" | "paymentLink"; msg: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!order || order === "error") return;
    setTracking(order.trackingNumber ?? "");
    setCourier(order.courier ?? "");
    setPayLink(order.paymentLink ?? "");
  }, [order]);

  if (order === null) return <div role="status" aria-label={t.loading} className="panel h-96" />;
  if (order === "error") return <LoadError onRetry={reload} />;

  const allowed = STATUS_TRANSITIONS[order.status];
  const final = isFinal(order.status);
  const ro = !status.writable;
  const target = next || order.status;
  const needTracking = requiresTracking(target) || order.status === "shipped";
  const dirty =
    Boolean(next) ||
    tracking.trim() !== (order.trackingNumber ?? "") ||
    courier.trim() !== (order.courier ?? "") ||
    payLink.trim() !== (order.paymentLink ?? "") ||
    Boolean(note.trim());

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!order || order === "error" || saving) return;
    setErr(null);
    if (requiresTracking(target) && !tracking.trim()) {
      setErr({ field: "tracking", msg: o.trackingRequired });
      return;
    }
    const body: MerchOrderUpdate = {};
    if (next) body.status = next;
    if (tracking.trim() !== (order.trackingNumber ?? "")) body.trackingNumber = tracking.trim() || null;
    if (courier.trim() !== (order.courier ?? "")) body.courier = courier.trim() || null;
    if (payLink.trim() !== (order.paymentLink ?? "")) body.paymentLink = payLink.trim() || null;
    if (note.trim()) body.note = note.trim();
    setSaving(true);
    try {
      const updated = await api<MerchOrder>(`/api/partner/orders/${order.id}`, { method: "PATCH", body });
      setOrder(updated);
      setNext("");
      setNote("");
      const notified = (body.status || body.paymentLink) && updated.customer.email;
      toast.show({ title: t.saved, text: notified ? o.buyerEmailed : body.status && !updated.customer.email ? o.noEmail : undefined });
    } catch (x) {
      const code = x instanceof ApiFail ? x.body.error : null;
      if (code === "tracking_required") setErr({ field: "tracking", msg: o.trackingRequired });
      else if (code === "invalid_transition") setErr({ msg: o.invalidTransition });
      else if (code === "invalid_body" && x instanceof ApiFail && x.body.issues?.some((i) => i.path.includes("paymentLink")))
        setErr({ field: "paymentLink", msg: t.order.paymentLink });
      else setErr({ msg: t.error });
    }
    setSaving(false);
  }

  const c = order.customer;
  return (
    <>
      <Link href="/partner" className="-ml-1 inline-flex h-11 items-center gap-1 px-1 text-t5 text-ink-2 hover:text-ink">
        <ChevronLeftIcon className="size-4" />
        {o.back}
      </Link>
      <div className="mt-1 flex flex-wrap items-center gap-3 px-1">
        <h1 className="text-t2 font-semibold tabular-nums md:text-d3">{order.number}</h1>
        <StatusPill status={order.status} label={merch.status[order.status]} />
      </div>
      <p className="mt-1 px-1 text-t5 text-ink-2">
        {formatDateTime(order.createdAt)} · {merch.checkout.methods[order.paymentMethod].label} · {rsd(order.totalCents)}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
        <div className="space-y-6">
          <section className="panel p-6 md:p-8" aria-labelledby="po-cust">
            <h2 id="po-cust" className="text-t3 font-semibold">
              {o.customer}
            </h2>
            <div className="mt-4 grid gap-6 md:grid-cols-2">
              <p className="text-t4">
                <span className="font-semibold">{c.name}</span>
                <br />
                {c.address}
                <br />
                {c.postalCode} {c.city}
              </p>
              <div className="space-y-2">
                <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className={`${btnSecondary} h-11 px-4 text-t5`}>
                  <PhoneIcon className="size-4" />
                  {c.phone}
                </a>
                {c.email && (
                  <a href={`mailto:${c.email}?subject=${encodeURIComponent(`${merch.order.title(order.number)}`)}`} className="block truncate text-t5 underline underline-offset-2">
                    {c.email}
                  </a>
                )}
              </div>
            </div>
            {c.note && (
              <div className="mt-6 rounded-[var(--radius-inner)] bg-fill p-4">
                <p className="text-t6 text-ink-2">{o.note}</p>
                <p className="mt-1 text-t4">{c.note}</p>
              </div>
            )}
          </section>

          <section className="panel p-6 md:p-8" aria-labelledby="po-items">
            <h2 id="po-items" className="mb-2 text-t3 font-semibold">
              {o.items}
            </h2>
            <ul className="divide-y divide-hairline">
              {order.items.map((it) => (
                <li key={it.id} className="flex items-center gap-4 py-3">
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-[var(--radius-control)] bg-fill">
                    {it.imageUrl && <Image src={it.imageUrl} alt="" fill sizes="56px" className="object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-t4 font-semibold">{it.productName}</span>
                    <span className="block text-t6 text-ink-2">
                      {[it.colorLabel, it.size, it.sku, it.madeToOrder ? merch.status.in_production : null].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="block text-t4 font-semibold">{it.quantity} ×</span>
                    <span className="block text-t6 text-ink-2">{rsd(it.unitPriceCents)}</span>
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1 border-t border-hairline pt-4 text-t5 tabular-nums">
              <div className="flex justify-between">
                <dt className="text-ink-2">{merch.cart.subtotal}</dt>
                <dd>{rsd(order.subtotalCents)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-2">{merch.cart.delivery}</dt>
                <dd>{rsd(order.deliveryCents)}</dd>
              </div>
              <div className="flex justify-between pt-1 text-t4 font-semibold">
                <dt>{merch.cart.total}</dt>
                <dd>{rsd(order.totalCents)}</dd>
              </div>
            </dl>
          </section>

          <section className="panel p-6 md:p-8" aria-labelledby="po-hist">
            <h2 id="po-hist" className="mb-4 text-t3 font-semibold">
              {o.history}
            </h2>
            <ol className="space-y-4">
              {[...order.events].reverse().map((ev) => (
                <li key={ev.id} className="flex gap-4">
                  <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-ink-2" />
                  <span className="min-w-0">
                    <span className="block text-t4 font-semibold">{merch.status[ev.status]}</span>
                    <span className="block text-t6 text-ink-2">
                      {formatDateTime(ev.createdAt)} · {o.actor[ev.actor]}
                    </span>
                    {ev.note && <span className="mt-1 block text-t5">{ev.note}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <form onSubmit={save} noValidate className="panel order-first space-y-4 p-6 md:p-8 lg:sticky lg:top-24 lg:order-none" aria-labelledby="po-status">
          <h2 id="po-status" className="text-t3 font-semibold">
            {o.changeStatus}
          </h2>
          {final ? (
            <p className="text-t5 text-ink-2">{o.final}</p>
          ) : (
            <fieldset disabled={ro}>
              <legend className="mb-2 text-t5 text-ink-2">{o.nextStatus}</legend>
              <div className="flex flex-wrap gap-2">
                {allowed.map((s) => {
                  const on = next === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setNext(on ? "" : s);
                        setErr(null);
                      }}
                      className={`h-11 rounded-[var(--radius-control)] px-4 text-t5 font-semibold transition-colors disabled:opacity-50 ${
                        on ? "bg-ink text-bg" : s === "cancelled" ? "bg-fill text-danger hover:bg-fill-2" : "bg-fill text-ink hover:bg-fill-2"
                      }`}
                    >
                      {merch.status[s]}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {(needTracking || order.trackingNumber) && (
            <div className="grid grid-cols-[minmax(0,1fr)_140px] gap-3">
              <Field label={o.tracking} error={err?.field === "tracking" ? err.msg : undefined}>
                {(p) => <input {...p} value={tracking} onChange={(e) => setTracking(e.target.value)} disabled={ro} className={`${inputCls} h-12 font-mono text-t5`} />}
              </Field>
              <Field label={o.courier}>
                {(p) => <input {...p} value={courier} onChange={(e) => setCourier(e.target.value)} disabled={ro} placeholder="Post Express" className={`${inputCls} h-12`} />}
              </Field>
            </div>
          )}

          {order.paymentMethod === "partner_link" && !final && (
            <Field label={o.paymentLink} error={err?.field === "paymentLink" ? err.msg : undefined}>
              {(p) => (
                <>
                  <input {...p} type="url" inputMode="url" value={payLink} onChange={(e) => setPayLink(e.target.value)} disabled={ro} placeholder="https://" className={`${inputCls} h-12 text-t5`} />
                  <p className="mt-2 text-t6 text-ink-2">{o.paymentLinkHint}</p>
                </>
              )}
            </Field>
          )}

          {!final && (
            <Field label={o.internalNote}>
              {(p) => <textarea {...p} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} disabled={ro} className={`${inputCls} resize-none py-3 text-t5`} />}
            </Field>
          )}

          {err && !err.field && (
            <p role="alert" className="text-t5 text-danger">
              {err.msg}
            </p>
          )}
          {!ro && !final && (
            <button type="submit" disabled={saving || !dirty} className={`${btnPrimary} w-full`}>
              {saving ? t.saving : next ? `${o.apply}: ${merch.status[next]}` : o.apply}
            </button>
          )}
        </form>
      </div>
    </>
  );
}
