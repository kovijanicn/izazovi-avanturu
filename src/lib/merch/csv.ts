import type { MerchOrder } from "@/types";
import { PAYMENT_LABEL, STATUS_LABEL } from "./labels";

/**
 * CSV porudžbina (jedan red po stavci). Separator `;` i BOM, da se u Excel-u sa srpskim
 * podešavanjima odmah otvori u kolonama. Iznosi u dinarima sa decimalnim zarezom.
 */
const HEADER = [
  "Broj",
  "Datum",
  "Status",
  "Kupac",
  "Telefon",
  "Email",
  "Adresa",
  "Poštanski broj",
  "Grad",
  "Napomena",
  "Plaćanje",
  "SKU",
  "Proizvod",
  "Boja",
  "Veličina",
  "Količina",
  "Cena (RSD)",
  "Stavka (RSD)",
  "Isporuka (RSD)",
  "Ukupno (RSD)",
  "Kurir",
  "Broj pošiljke",
];

const rsd = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

/** Polje sa navodnicima; vodeći =, +, -, @ se neutrališu (CSV injection u Excel-u). */
export function csvCell(value: string | number | null | undefined): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function ordersToCsv(orders: MerchOrder[]): string {
  const rows = [HEADER.map(csvCell).join(";")];
  for (const o of orders) {
    for (const i of o.items) {
      rows.push(
        [
          o.number,
          o.createdAt.slice(0, 16).replace("T", " "),
          STATUS_LABEL[o.status],
          o.customer.name,
          o.customer.phone,
          o.customer.email,
          o.customer.address,
          o.customer.postalCode,
          o.customer.city,
          o.customer.note,
          PAYMENT_LABEL[o.paymentMethod],
          i.sku,
          i.productName,
          i.colorLabel,
          i.size,
          i.quantity,
          rsd(i.unitPriceCents),
          rsd(i.lineTotalCents),
          rsd(o.deliveryCents),
          rsd(o.totalCents),
          o.courier,
          o.trackingNumber,
        ]
          .map(csvCell)
          .join(";"),
      );
    }
  }
  return `﻿${rows.join("\r\n")}\r\n`;
}
