import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { MerchOrderPublic, MerchOrderStatus } from "@/types";
import { merch } from "@/i18n/sr-merch";
import { getOrderForBuyer } from "@/lib/merch/orders";
import { formatPrice } from "@/lib/pricing";
import { formatDateLong, formatDateTime } from "@/components/ui/format";
import { btnPrimary, btnSecondary } from "@/components/ui/button";
import { CheckIcon, ExternalIcon } from "@/components/ui/icons";
import { MerchChrome } from "@/components/merch/MerchChrome";
import { CopyButton } from "@/components/merch/CopyButton";
import { PhoneIcon } from "@/components/merch/icons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: merch.order.meta, robots: { index: false, follow: false } };

const o = merch.order;
const rsd = (v: number) => formatPrice(v, "RSD");

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string; nova?: string }> };

/** Koraci vremenske linije: glavni tok + „Čeka uplatu"/„U izradi" samo kad su deo ove porudžbine. */
function steps(order: MerchOrderPublic): MerchOrderStatus[] {
  const seen = new Set(order.timeline.map((e) => e.status));
  const list: MerchOrderStatus[] = ["new", "confirmed"];
  if (seen.has("awaiting_payment") || order.paymentMethod !== "cod") list.push("awaiting_payment");
  if (seen.has("in_production") || order.items.some((i) => i.madeToOrder)) list.push("in_production");
  list.push("shipped", "delivered");
  return list;
}

function Timeline({ order }: { order: MerchOrderPublic }) {
  const at = new Map<MerchOrderStatus, string>();
  for (const e of order.timeline) at.set(e.status, e.at);
  const list = steps(order);
  const ended = order.status === "cancelled" || order.status === "returned";
  const currentIdx = ended ? -1 : list.indexOf(order.status);
  // Partner može preskočiti korake (npr. Nova → Poslata): sve pre trenutnog je završeno.
  const reached = (i: number) => (ended ? at.has(list[i]) : i <= currentIdx);

  return (
    <ol className="relative">
      {list.map((s, i) => {
        const done = reached(i);
        const current = !ended && i === currentIdx;
        const last = i === list.length - 1;
        return (
          <li key={s} className="relative flex gap-4 pb-6 last:pb-0" aria-current={current ? "step" : undefined}>
            {!last && (
              <span
                aria-hidden
                className={`absolute top-8 bottom-0 left-[13px] w-0.5 rounded-full ${reached(i + 1) ? "bg-ink" : "bg-fill-2"}`}
              />
            )}
            <span
              aria-hidden
              className={`relative grid size-7 shrink-0 place-items-center rounded-full ${
                current ? "bg-accent text-on-accent" : done ? "bg-ink text-bg" : "bg-fill shadow-[inset_0_0_0_2px_var(--fill-2)]"
              }`}
            >
              {done && !current && <CheckIcon className="size-4" />}
              {current && <span className="size-2 rounded-full bg-on-accent" />}
            </span>
            <span className="min-w-0 pt-0.5">
              <span className={`block text-t4 ${done ? "font-semibold" : "text-ink-2"}`}>{merch.status[s]}</span>
              {at.get(s) && <span className="block text-t6 text-ink-2">{formatDateTime(at.get(s)!)}</span>}
            </span>
          </li>
        );
      })}
      {ended && (
        <li className="relative flex gap-4 pt-6">
          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-danger text-bg">
            <span className="h-0.5 w-3 rounded-full bg-bg" />
          </span>
          <span className="pt-0.5">
            <span className="block text-t4 font-semibold">{merch.status[order.status]}</span>
            {at.get(order.status) && <span className="block text-t6 text-ink-2">{formatDateTime(at.get(order.status)!)}</span>}
          </span>
        </li>
      )}
    </ol>
  );
}

function Row({ label, value, copy }: { label: string; value: string; copy?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <dt className="text-t5 text-ink-2">{label}</dt>
      <dd className="flex min-w-0 items-center gap-1 text-right text-t5 font-semibold tabular-nums">
        <span className="break-all">{value}</span>
        {copy && <CopyButton value={value} label={label} />}
      </dd>
    </div>
  );
}

export default async function MerchOrderPage({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const order = await getOrderForBuyer(id, sp.t);

  if (!order) {
    return (
      <MerchChrome>
        <div className="mx-auto max-w-sm px-4 pt-24 pb-24 text-center">
          <h1 className="text-t2 font-semibold">{o.notFoundTitle}</h1>
          <p className="mt-2 text-t4 text-ink-2">{o.notFoundText}</p>
          <Link href="/merch" className={`${btnSecondary} mt-8`}>
            {o.backToMerch}
          </Link>
        </div>
      </MerchChrome>
    );
  }

  const company = order.partner.company;
  const fresh = sp.nova === "1";
  const bank = order.paymentMethod === "bank_ips" && order.partner.bank;
  const open = !["cancelled", "returned", "delivered"].includes(order.status);
  const showBank = bank && open && ["new", "confirmed", "awaiting_payment"].includes(order.status);
  const showPay = order.paymentLink && open && order.status !== "shipped";

  return (
    <MerchChrome>
      <div className="mx-auto w-full max-w-[1080px] px-4 pt-6 pb-24 md:px-8 md:pt-12">
        {fresh && (
          <section className="panel mb-6 flex gap-4 p-6 md:p-8" aria-labelledby="ord-ok">
            <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-[var(--radius-control)] bg-accent text-on-accent">
              <CheckIcon className="size-6" />
            </span>
            <div className="min-w-0">
              <h2 id="ord-ok" className="text-t2 font-semibold">
                {o.confirmedTitle}
              </h2>
              <p className="mt-2 text-t4">
                {o.confirmedText(company.name)} {o.next[order.paymentMethod](order.deliveryDays.min, order.deliveryDays.max)}
              </p>
              <p className="mt-2 text-t5 text-ink-2">{order.customer.email ? o.emailSent(order.customer.email) : o.noEmail}</p>
            </div>
          </section>
        )}

        <div className="px-1">
          <h1 className="text-t2 font-semibold md:text-d3">{o.title(order.number)}</h1>
          <p className="mt-1 text-t5 text-ink-2">
            {o.placed(formatDateLong(order.createdAt))} · {merch.status[order.status]}
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
          <div className="space-y-6">
            {(showPay || showBank) && (
              <section className="panel p-6 md:p-8" aria-labelledby="ord-pay">
                <h2 id="ord-pay" className="text-t3 font-semibold">
                  {showPay ? merch.checkout.payment : o.bank}
                </h2>
                {showPay && (
                  <>
                    <a href={order.paymentLink!} target="_blank" rel="noopener noreferrer" className={`${btnPrimary} mt-6 h-14 w-full md:w-auto`}>
                      {o.pay(rsd(order.totalCents))}
                      <ExternalIcon className="size-5" />
                    </a>
                    <p className="mt-3 text-t5 text-ink-2">{o.payNote(company.name)}</p>
                  </>
                )}
                {!showPay && bank && (
                  <dl className="mt-4 divide-y divide-hairline">
                    <Row label={o.bankRecipient} value={bank.recipient} />
                    <Row label={o.bankAccount} value={bank.account} copy />
                    <Row label={o.bankAmount} value={rsd(order.totalCents)} />
                    <Row label={o.bankReference} value={order.number} copy />
                  </dl>
                )}
              </section>
            )}

            <section className="panel p-6 md:p-8" aria-labelledby="ord-tl">
              <h2 id="ord-tl" className="mb-6 text-t3 font-semibold">
                {o.timeline}
              </h2>
              <Timeline order={order} />
              {order.trackingNumber && (
                <dl className="mt-6 divide-y divide-hairline rounded-[var(--radius-inner)] bg-fill px-4">
                  <Row label={o.tracking} value={order.trackingNumber} copy />
                  {order.courier && <Row label={o.courier} value={order.courier} />}
                </dl>
              )}
              {order.status === "cancelled" && <p className="mt-6 text-t5 text-ink-2">{o.cancelledNote}</p>}
            </section>

            <section className="panel p-6 md:p-8" aria-labelledby="ord-items">
              <h2 id="ord-items" className="mb-4 text-t3 font-semibold">
                {o.items}
              </h2>
              <ul className="divide-y divide-hairline">
                {order.items.map((it) => (
                  <li key={it.id} className="flex items-center gap-4 py-3">
                    <span className="relative size-16 shrink-0 overflow-hidden rounded-[var(--radius-control)] bg-fill">
                      {it.imageUrl && <Image src={it.imageUrl} alt="" fill sizes="64px" className="object-cover" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-t4 font-semibold">{it.productName}</span>
                      <span className="block text-t5 text-ink-2">
                        {[it.colorLabel, it.size, `${it.quantity} kom.`].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <span className="shrink-0 text-t4 tabular-nums">{rsd(it.lineTotalCents)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-4 space-y-2 border-t border-hairline pt-4 text-t5 tabular-nums">
                <div className="flex justify-between">
                  <dt className="text-ink-2">{merch.cart.subtotal}</dt>
                  <dd>{rsd(order.subtotalCents)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-2">{merch.cart.delivery}</dt>
                  <dd>{order.deliveryCents === 0 ? merch.cart.deliveryFree : rsd(order.deliveryCents)}</dd>
                </div>
                <div className="flex items-baseline justify-between pt-2">
                  <dt className="text-t4 font-semibold">{merch.cart.total}</dt>
                  <dd className="text-t3 font-semibold">{rsd(order.totalCents)}</dd>
                </div>
              </dl>
            </section>
          </div>

          <aside className="space-y-6 lg:sticky lg:top-24">
            <section className="panel p-6" aria-labelledby="ord-addr">
              <h2 id="ord-addr" className="text-t4 font-semibold">
                {o.deliveryTo}
              </h2>
              <p className="mt-2 text-t5">
                {order.customer.name}
                <br />
                {order.customer.address}
                <br />
                {order.customer.postalCode} {order.customer.city}
                <br />
                <span className="text-ink-2">{order.customer.phone}</span>
              </p>
              <h2 className="mt-6 text-t4 font-semibold">{o.paymentMethod}</h2>
              <p className="mt-1 text-t5">{merch.checkout.methods[order.paymentMethod].label}</p>
            </section>

            <section className="panel p-6" aria-labelledby="ord-seller">
              <h2 id="ord-seller" className="text-t4 font-semibold">
                {o.seller}
              </h2>
              <p className="mt-2 text-t5">
                {company.name}
                <br />
                <span className="text-ink-2">{company.address}</span>
                <br />
                <span className="text-ink-2">{o.sellerLine(company.pib, company.mb)}</span>
              </p>
              <p className="mt-4 text-t5 text-ink-2">{o.contact}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={`mailto:${company.email}?subject=${encodeURIComponent(o.title(order.number))}`} className={`${btnSecondary} h-11 px-4 text-t5`}>
                  {company.email}
                </a>
                <a href={`tel:${company.phone.replace(/[^\d+]/g, "")}`} className={`${btnSecondary} h-11 px-4 text-t5`}>
                  <PhoneIcon className="size-4" />
                  {company.phone}
                </a>
              </div>
              <Link href="/merch/uslovi" className="mt-4 inline-flex h-11 items-center text-t5 underline underline-offset-2">
                {merch.terms.footer}
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </MerchChrome>
  );
}
