import { workdays } from "@/i18n/sr-merch";
import type { MerchCompany, MerchOrder, MerchOrderItem, MerchOrderPublic } from "@/types";
import { formatRsd, PAYMENT_LABEL, STATUS_LABEL } from "@/lib/merch/labels";
import type { EmailMessage } from "./provider";
import { C, escapeHtml, layout, linkFallback } from "./templates";

/**
 * Mejlovi za merch. Prodavac je partner: njegovi podaci stoje u svakom mejlu kupcu.
 * Isti stil B kao ostali mejlovi (layout iz templates.ts).
 */

function itemsTable(items: MerchOrderItem[], totals: { subtotalCents: number; deliveryCents: number; totalCents: number }): string {
  const row = (left: string, right: string, strong = false) =>
    `<tr><td style="padding:8px 0;border-top:1px solid ${C.hairline};font-size:15px;line-height:1.4;color:${C.ink}${strong ? ";font-weight:600" : ""}">${left}</td><td align="right" style="padding:8px 0 8px 12px;border-top:1px solid ${C.hairline};font-size:15px;line-height:1.4;color:${C.ink};white-space:nowrap${strong ? ";font-weight:600" : ""}">${right}</td></tr>`;
  const lines = items.map((i) => {
    const variant = [i.colorLabel, i.size].filter(Boolean).join(" · ");
    return row(
      `${escapeHtml(i.productName)}${variant ? `<br><span style="color:${C.ink2}">${escapeHtml(variant)} · ${i.quantity} kom.</span>` : `<br><span style="color:${C.ink2}">${i.quantity} kom.</span>`}`,
      escapeHtml(formatRsd(i.lineTotalCents)),
    );
  });
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px">${[
    ...lines,
    row("Isporuka", totals.deliveryCents === 0 ? "Besplatna" : escapeHtml(formatRsd(totals.deliveryCents))),
    row("Ukupno", escapeHtml(formatRsd(totals.totalCents)), true),
  ].join("")}</table>`;
}

const sellerLine = (c: MerchCompany) =>
  `Prodavac: ${escapeHtml(c.name)}, ${escapeHtml(c.address)}, PIB ${escapeHtml(c.pib)}, MB ${escapeHtml(c.mb)} · ${escapeHtml(c.email)} · ${escapeHtml(c.phone)}`;

const sellerText = (c: MerchCompany) => `Prodavac: ${c.name}, ${c.address}, PIB ${c.pib}, MB ${c.mb}, ${c.email}, ${c.phone}`;

function nextStep(order: MerchOrderPublic): string {
  const days = workdays(order.deliveryDays.min, order.deliveryDays.max);
  switch (order.paymentMethod) {
    case "cod":
      return `Plaćaš kuriru pri preuzimanju (${formatRsd(order.totalCents)}). ${order.partner.company.name} te zove ako nešto treba da proveri, a paket stiže za ${days}.`;
    case "partner_link":
      return `${order.partner.company.name} će ti poslati link za plaćanje karticom. Kad uplata prođe, paket stiže za ${days}.`;
    case "bank_ips":
      return `Uplati ${formatRsd(order.totalCents)} na račun prodavca (podaci ispod, poziv na broj ${order.number}). Posle uplate paket stiže za ${days}.`;
  }
}

function bankBlock(order: MerchOrderPublic): string[] {
  const b = order.partner.bank;
  if (order.paymentMethod !== "bank_ips" || !b) return [];
  return [
    `Primalac: <strong>${escapeHtml(b.recipient)}</strong><br>Račun: <strong>${escapeHtml(b.account)}</strong> (${escapeHtml(b.bankName)})<br>Iznos: <strong>${escapeHtml(formatRsd(order.totalCents))}</strong><br>Poziv na broj: <strong>${escapeHtml(order.number)}</strong>`,
  ];
}

export interface MerchBuyerEmailInput {
  to: string;
  order: MerchOrderPublic;
  statusUrl: string;
}

/** Potvrda porudžbine kupcu (samo ako je ostavio email). */
export function merchOrderBuyerEmail({ to, order, statusUrl }: MerchBuyerEmailInput): EmailMessage {
  const c = order.partner.company;
  return {
    to,
    kind: "merch_order_buyer",
    subject: `Porudžbina ${order.number} je primljena`,
    html: layout({
      preheader: `${order.partner.company.name} je primio tvoju porudžbinu ${order.number}.`,
      title: `Porudžbina ${order.number} je primljena`,
      paragraphs: [
        `Hvala, ${escapeHtml(order.customer.name.split(" ")[0])}! ${escapeHtml(nextStep(order))}`,
        itemsTable(order.items, order),
        `Način plaćanja: <strong>${escapeHtml(PAYMENT_LABEL[order.paymentMethod])}</strong><br>Adresa: ${escapeHtml(order.customer.address)}, ${escapeHtml(order.customer.postalCode)} ${escapeHtml(order.customer.city)}`,
        ...bankBlock(order),
      ],
      button: { label: "Prati porudžbinu", href: statusUrl },
      afterButton: [
        "Na stranici porudžbine vidiš status, broj pošiljke i link za plaćanje kad ga prodavac pošalje.",
        linkFallback(statusUrl),
      ],
      footnote: `${sellerLine(c)}<br>Merch izrađuje, šalje i naplaćuje prodavac. Reklamacije i odustanak (14 dana): ${escapeHtml(c.email)}.`,
    }),
    text: [
      `Porudžbina ${order.number} je primljena`,
      "",
      nextStep(order),
      "",
      ...order.items.map((i) => `- ${i.productName}${[i.colorLabel, i.size].filter(Boolean).length ? ` (${[i.colorLabel, i.size].filter(Boolean).join(", ")})` : ""} × ${i.quantity}: ${formatRsd(i.lineTotalCents)}`),
      `Isporuka: ${order.deliveryCents === 0 ? "besplatna" : formatRsd(order.deliveryCents)}`,
      `Ukupno: ${formatRsd(order.totalCents)}`,
      `Plaćanje: ${PAYMENT_LABEL[order.paymentMethod]}`,
      "",
      `Prati porudžbinu: ${statusUrl}`,
      "",
      sellerText(c),
    ].join("\n"),
  };
}

export interface MerchPartnerEmailInput {
  to: string;
  order: MerchOrder;
  consoleUrl: string;
}

/** Nova porudžbina partneru: sve što treba za pakovanje i poziv kupcu. */
export function merchOrderPartnerEmail({ to, order, consoleUrl }: MerchPartnerEmailInput): EmailMessage {
  const k = order.customer;
  return {
    to,
    kind: "merch_order_partner",
    subject: `Nova porudžbina ${order.number} · ${formatRsd(order.totalCents)}`,
    html: layout({
      preheader: `${k.name}, ${k.city} · ${PAYMENT_LABEL[order.paymentMethod]}`,
      title: `Nova porudžbina ${order.number}`,
      paragraphs: [
        `<strong>${escapeHtml(k.name)}</strong><br>${escapeHtml(k.address)}, ${escapeHtml(k.postalCode)} ${escapeHtml(k.city)}<br>Telefon: ${escapeHtml(k.phone)}${k.email ? `<br>Email: ${escapeHtml(k.email)}` : "<br>Bez emaila: kupca obavesti telefonom/SMS-om."}${k.note ? `<br>Napomena: ${escapeHtml(k.note)}` : ""}`,
        itemsTable(order.items, order),
        `Plaćanje: <strong>${escapeHtml(PAYMENT_LABEL[order.paymentMethod])}</strong>${order.paymentMethod === "partner_link" ? ". Ubaci link za plaćanje u konzoli; kupac ga dobija mejlom." : ""}`,
      ],
      button: { label: "Otvori u konzoli", href: consoleUrl },
      afterButton: [linkFallback(consoleUrl)],
      footnote: "Mejl je poslat partneru jer je njegova adresa u podešavanjima merch konzole.",
    }),
    text: [
      `Nova porudžbina ${order.number}`,
      "",
      `${k.name}, ${k.address}, ${k.postalCode} ${k.city}`,
      `Telefon: ${k.phone}${k.email ? ` · ${k.email}` : ""}`,
      k.note ? `Napomena: ${k.note}` : "",
      "",
      ...order.items.map((i) => `- ${i.sku} ${i.productName} × ${i.quantity}: ${formatRsd(i.lineTotalCents)}`),
      `Ukupno: ${formatRsd(order.totalCents)} · ${PAYMENT_LABEL[order.paymentMethod]}`,
      "",
      `Konzola: ${consoleUrl}`,
    ].join("\n"),
  };
}

const STATUS_LEAD: Record<MerchOrderPublic["status"], string> = {
  new: "Porudžbina je primljena.",
  confirmed: "Prodavac je potvrdio porudžbinu i sprema paket.",
  awaiting_payment: "Porudžbina čeka uplatu.",
  in_production: "Tvoj merch je u izradi.",
  shipped: "Paket je poslat.",
  delivered: "Paket je isporučen. Uživaj!",
  cancelled: "Porudžbina je otkazana.",
  returned: "Povraćaj je evidentiran.",
};

/** Promena statusa kupcu. */
export function merchStatusEmail({ to, order, statusUrl }: MerchBuyerEmailInput): EmailMessage {
  const c = order.partner.company;
  const label = STATUS_LABEL[order.status];
  const paragraphs = [escapeHtml(STATUS_LEAD[order.status])];
  if (order.status === "shipped" && order.trackingNumber) {
    paragraphs.push(
      `Kurir: <strong>${escapeHtml(order.courier ?? order.partner.delivery.courier)}</strong><br>Broj pošiljke: <strong>${escapeHtml(order.trackingNumber)}</strong>`,
    );
    if (order.paymentMethod === "cod") paragraphs.push(`Kuriru plaćaš ${escapeHtml(formatRsd(order.totalCents))}.`);
  }
  if (order.status === "awaiting_payment" && !order.paymentLink) paragraphs.push(...bankBlock(order));
  if (order.status === "cancelled") paragraphs.push(`Ako si već platio, ${escapeHtml(c.name)} vraća novac. Pitanja: ${escapeHtml(c.email)}.`);
  const pay = order.paymentLink && ["awaiting_payment", "new", "confirmed"].includes(order.status);
  return {
    to,
    kind: "merch_status",
    subject: `${order.number}: ${label}`,
    html: layout({
      preheader: STATUS_LEAD[order.status],
      title: `Porudžbina ${order.number}: ${label}`,
      paragraphs,
      button: pay ? { label: `Plati ${formatRsd(order.totalCents)}`, href: order.paymentLink! } : { label: "Prati porudžbinu", href: statusUrl },
      afterButton: pay
        ? [`Link vodi na naplatu prodavca (${escapeHtml(c.name)}). Status porudžbine: <a href="${escapeHtml(statusUrl)}" style="color:${C.ink2}">otvori</a>.`]
        : [linkFallback(statusUrl)],
      footnote: sellerLine(c),
    }),
    text: [
      `Porudžbina ${order.number}: ${label}`,
      "",
      STATUS_LEAD[order.status],
      order.trackingNumber ? `Broj pošiljke: ${order.trackingNumber} (${order.courier ?? ""})` : "",
      pay ? `Plati: ${order.paymentLink}` : "",
      `Status: ${statusUrl}`,
      "",
      sellerText(c),
    ]
      .filter((l, i, a) => l !== "" || a[i - 1] !== "")
      .join("\n"),
  };
}
