import type { Trip } from "@/types";
import { formatPrice } from "@/lib/pricing";
import type { EmailMessage } from "./provider";

/**
 * Šabloni mejlova (srpski, latinica). Stil B na svetloj podlozi: #f5f5f7 pozadina, bela kartica,
 * tamno sivi tekst, zlatno-narandžasto dugme (#f2b35b) sa crnim tekstom, zaobljeni oblici.
 * Tabele i inline stilovi zbog mejl klijenata (Gmail, Outlook).
 */
export const C = {
  bg: "#f5f5f7",
  card: "#ffffff",
  ink: "#1d1d1f",
  ink2: "#6e6e73",
  hairline: "#e5e5ea",
  accent: "#f2b35b",
  onAccent: "#000000",
};
export const FONT = "Onest, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const BRAND = "Izazovi avanturu";

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export interface LayoutInput {
  preheader: string;
  title: string;
  paragraphs: string[]; // već escape-ovan HTML
  button?: { label: string; href: string };
  afterButton?: string[]; // već escape-ovan HTML
  footnote?: string;
}

export function layout({ preheader, title, paragraphs, button, afterButton = [], footnote }: LayoutInput): string {
  const p = (html: string) =>
    `<p style="margin:0 0 16px;font-size:17px;line-height:1.47;color:${C.ink}">${html}</p>`;
  const btn = button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px"><tr><td style="border-radius:999px;background:${C.accent}">
<a href="${escapeHtml(button.href)}" style="display:inline-block;padding:15px 28px;font-family:${FONT};font-size:17px;font-weight:600;line-height:22px;color:${C.onAccent};text-decoration:none;border-radius:999px">${escapeHtml(button.label)}</a>
</td></tr></table>`
    : "";
  return `<!doctype html>
<html lang="sr-Latn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};font-family:${FONT};-webkit-font-smoothing:antialiased">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.bg}"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td style="padding:0 8px 16px;font-size:15px;font-weight:600;color:${C.ink}">${BRAND}</td></tr>
<tr><td style="background:${C.card};border-radius:28px;padding:32px 28px">
<h1 style="margin:0 0 16px;font-size:28px;line-height:1.2;font-weight:600;letter-spacing:-0.01em;color:${C.ink}">${escapeHtml(title)}</h1>
${paragraphs.map(p).join("\n")}
${btn}
${afterButton.map((h) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.4;color:${C.ink2}">${h}</p>`).join("\n")}
</td></tr>
<tr><td style="padding:16px 8px 0;font-size:12px;line-height:1.5;color:${C.ink2}">${footnote ? `${footnote}<br>` : ""}${BRAND} · blueprint putovanja koja smo snimili i prošli sami.</td></tr>
</table></td></tr></table></body></html>`;
}

export const linkFallback = (href: string) =>
  `Ako dugme ne radi, kopiraj ovaj link u browser:<br><a href="${escapeHtml(href)}" style="color:${C.ink2};word-break:break-all">${escapeHtml(href)}</a>`;

// ───────────────────────── šabloni ─────────────────────────

export interface PurchaseEmailInput {
  to: string;
  trip: Pick<Trip, "title" | "slug">;
  amountCents: number;
  accessLink: string;
  /** Link za ponovnu prijavu kad magic link istekne. */
  loginUrl: string;
}

export function purchaseConfirmationEmail({ to, trip, amountCents, accessLink, loginUrl }: PurchaseEmailInput): EmailMessage {
  const title = escapeHtml(trip.title);
  const price = escapeHtml(formatPrice(amountCents));
  return {
    to,
    kind: "purchase_confirmation",
    subject: `Tvoj blueprint: ${trip.title}`,
    html: layout({
      preheader: `Uplata je prošla. Otvori materijale za ${trip.title} jednim klikom.`,
      title: "Uplata je prošla",
      paragraphs: [
        `Hvala! Blueprint <strong>${title}</strong> je tvoj (${price}).`,
        "Ruta dan po dan, mapa, video, budžet i spisak za pakovanje čekaju te na jednom mestu.",
      ],
      button: { label: "Otvori materijale", href: accessLink },
      afterButton: [
        `Link te prijavljuje bez lozinke i važi kratko. Kasnije se prijavi na <a href="${escapeHtml(loginUrl)}" style="color:${C.ink}">${escapeHtml(loginUrl.replace(/^https?:\/\//, ""))}</a> sa ovim emailom.`,
        linkFallback(accessLink),
      ],
      footnote: "Ako nisi ti kupio ovaj blueprint, samo odgovori na ovaj mejl.",
    }),
    text: [
      "Uplata je prošla",
      "",
      `Hvala! Blueprint „${trip.title}" je tvoj (${formatPrice(amountCents)}).`,
      "",
      `Otvori materijale: ${accessLink}`,
      "",
      `Link važi kratko. Kasnije se prijavi na ${loginUrl} sa ovim emailom.`,
      "",
      BRAND,
    ].join("\n"),
  };
}

export interface MagicLinkEmailInput {
  to: string;
  link: string;
  /** Kad je poslat zato što kupac već ima ovo putovanje. */
  ownedTripTitle?: string;
}

export function magicLinkEmail({ to, link, ownedTripTitle }: MagicLinkEmailInput): EmailMessage {
  const owned = ownedTripTitle !== undefined;
  const title = owned ? "Već imaš ovo putovanje" : "Prijava jednim klikom";
  const lead = owned
    ? `Blueprint <strong>${escapeHtml(ownedTripTitle)}</strong> je već na tvom nalogu, nema potrebe da ga plaćaš ponovo.`
    : `Klikni na dugme da se prijaviš u ${BRAND}. Lozinka ti ne treba.`;
  return {
    to,
    kind: "magic_link",
    subject: owned ? `Već imaš: ${ownedTripTitle}` : `Prijava u ${BRAND}`,
    html: layout({
      preheader: owned ? "Tvoj link za pristup materijalima." : "Tvoj link za prijavu važi kratko.",
      title,
      paragraphs: [lead],
      button: { label: owned ? "Otvori materijale" : "Prijavi se", href: link },
      afterButton: ["Link važi kratko i može da se iskoristi jednom.", linkFallback(link)],
      footnote: "Ako nisi tražio ovaj mejl, slobodno ga zanemari.",
    }),
    text: [
      title,
      "",
      owned ? `Blueprint „${ownedTripTitle}" je već na tvom nalogu.` : `Prijava u ${BRAND}, bez lozinke.`,
      "",
      `${owned ? "Otvori materijale" : "Prijavi se"}: ${link}`,
      "",
      "Link važi kratko i može da se iskoristi jednom. Ako nisi tražio ovaj mejl, zanemari ga.",
    ].join("\n"),
  };
}

export interface RefundEmailInput {
  to: string;
  trip: Pick<Trip, "title">;
  amountCents: number;
}

export function refundEmail({ to, trip, amountCents }: RefundEmailInput): EmailMessage {
  const price = formatPrice(amountCents);
  return {
    to,
    kind: "refund",
    subject: `Povraćaj novca: ${trip.title}`,
    html: layout({
      preheader: `Vratili smo ${price} za ${trip.title}.`,
      title: "Novac je vraćen",
      paragraphs: [
        `Vratili smo ti <strong>${escapeHtml(price)}</strong> za blueprint <strong>${escapeHtml(trip.title)}</strong>.`,
        "Novac obično stigne na karticu za 5 do 10 radnih dana, zavisno od banke. Pristup materijalima je zatvoren.",
        "Ako želiš da nam kažeš šta nije valjalo, samo odgovori na ovaj mejl. Svaki odgovor čitamo.",
      ],
    }),
    text: [
      "Novac je vraćen",
      "",
      `Vratili smo ti ${price} za blueprint „${trip.title}".`,
      "Novac obično stigne za 5 do 10 radnih dana. Pristup materijalima je zatvoren.",
      "",
      BRAND,
    ].join("\n"),
  };
}

export interface NewDeviceEmailInput {
  to: string;
  deviceName: string;
  revokedNames: string[];
  maxDevices: number;
  accountUrl: string;
}

/** Nova prijava je odjavila najstariji uređaj (najviše `maxDevices` po nalogu). */
export function newDeviceEmail({ to, deviceName, revokedNames, maxDevices, accountUrl }: NewDeviceEmailInput): EmailMessage {
  const revoked = revokedNames.join(", ");
  return {
    to,
    kind: "new_device",
    subject: `Nova prijava: ${deviceName}`,
    html: layout({
      preheader: `Prijavio si se na uređaju ${deviceName}.`,
      title: "Nova prijava na nalog",
      paragraphs: [
        `Prijavio si se na uređaju <strong>${escapeHtml(deviceName)}</strong>.`,
        `Na nalogu može biti najviše ${maxDevices} prijavljena uređaja, pa smo odjavili: <strong>${escapeHtml(revoked)}</strong>. Tamo se samo prijavi ponovo istim emailom.`,
      ],
      button: { label: "Pogledaj uređaje", href: accountUrl },
      afterButton: ["Ako se nisi ti prijavio, otvori nalog i izaberi „Odjavi sve uređaje“."],
    }),
    text: [
      "Nova prijava na nalog",
      "",
      `Prijavio si se na uređaju ${deviceName}.`,
      `Najviše ${maxDevices} uređaja može biti prijavljeno, pa smo odjavili: ${revoked}.`,
      "",
      `Uređaji: ${accountUrl}`,
      "Ako se nisi ti prijavio, izaberi „Odjavi sve uređaje“.",
    ].join("\n"),
  };
}

export interface AccountLockedEmailInput {
  to: string;
  reason: "rate" | "sharing" | "manual";
  unlockLink: string;
  hours: number;
}

/** Privremeno zaključan pristup materijalima, sa linkom za otključavanje. */
export function accountLockedEmail({ to, reason, unlockLink, hours }: AccountLockedEmailInput): EmailMessage {
  const why =
    reason === "sharing"
      ? "Tvoj nalog je za kratko vreme otvoren sa mnogo različitih mesta, što liči na deljenje naloga."
      : reason === "rate"
        ? "Sa tvog naloga je stiglo neuobičajeno mnogo zahteva za materijale, što liči na automatsko preuzimanje."
        : "Pristup je zaključan ručno.";
  return {
    to,
    kind: "account_locked",
    subject: "Pristup materijalima je privremeno zaključan",
    html: layout({
      preheader: "Otključaj pristup jednim klikom.",
      title: "Pristup je privremeno zaključan",
      paragraphs: [
        escapeHtml(why),
        `Ako si to bio ti, klikni na dugme i nastavi gde si stao. Bez dugmeta se zaključavanje samo skida za ${hours} h.`,
      ],
      button: { label: "Otključaj pristup", href: unlockLink },
      afterButton: [
        "Blueprint je licenca za jednu osobu ili jedno društvo na istom putu. Molimo te da ga ne deliš.",
        linkFallback(unlockLink),
      ],
    }),
    text: [
      "Pristup je privremeno zaključan",
      "",
      why,
      `Otključaj: ${unlockLink}`,
      `Bez toga se zaključavanje samo skida za ${hours} h.`,
    ].join("\n"),
  };
}
