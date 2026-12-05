import type { MerchOrder, MerchOrderPublic } from "@/types";
import { sendEmailSafe } from "@/lib/email";
import { merchOrderBuyerEmail, merchOrderPartnerEmail, merchStatusEmail } from "@/lib/email/merch-templates";
import { partnerEmails } from "./access";
import { formatRsd, PAYMENT_LABEL } from "./labels";
import type { StoredMerchSettings } from "./store";
import { deliverWebhook, webhookPayload } from "./webhook";

/**
 * Obaveštenja: nova porudžbina → mejl kupcu (ako ima email) + mejl partneru + Telegram (ako je token
 * podešen) + webhook (ako je URL podešen). Promena statusa → mejl kupcu; otkazivanje i webhook.
 * Nijedno obaveštenje ne obara porudžbinu: greške se samo beleže.
 */

/** Telegram Bot API `sendMessage` (3 s). */
export async function sendTelegram(token: string, chatId: string, text: string, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  try {
    const res = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) console.warn(`telegram sendMessage: HTTP ${res.status}`);
    return res.ok;
  } catch (err) {
    console.warn("telegram sendMessage failed:", (err as Error).message);
    return false;
  }
}

export function telegramOrderText(order: MerchOrder, consoleUrl: string): string {
  const k = order.customer;
  return [
    `Nova porudžbina ${order.number} · ${formatRsd(order.totalCents)}`,
    `${k.name}, ${k.postalCode} ${k.city} · ${k.phone}`,
    ...order.items.map((i) => `• ${i.productName}${[i.colorLabel, i.size].filter(Boolean).length ? ` (${[i.colorLabel, i.size].filter(Boolean).join(", ")})` : ""} × ${i.quantity}`),
    `Plaćanje: ${PAYMENT_LABEL[order.paymentMethod]}`,
    consoleUrl,
  ].join("\n");
}

const partnerInbox = (s: StoredMerchSettings) => s.notifications.email ?? partnerEmails()[0] ?? null;

export async function notifyNewOrder(
  order: MerchOrder,
  publicOrder: MerchOrderPublic,
  settings: StoredMerchSettings,
  urls: { status: string; console: string },
): Promise<void> {
  const tasks: Promise<unknown>[] = [];
  if (order.customer.email) {
    tasks.push(sendEmailSafe(merchOrderBuyerEmail({ to: order.customer.email, order: publicOrder, statusUrl: urls.status })));
  }
  const inbox = partnerInbox(settings);
  if (inbox) tasks.push(sendEmailSafe(merchOrderPartnerEmail({ to: inbox, order, consoleUrl: urls.console })));
  const { telegramBotToken, telegramChatId } = settings.notifications;
  if (telegramBotToken && telegramChatId) tasks.push(sendTelegram(telegramBotToken, telegramChatId, telegramOrderText(order, urls.console)));
  if (settings.webhook.url && settings.webhook.secret) {
    tasks.push(deliverWebhook(settings.webhook.url, settings.webhook.secret, webhookPayload("order.created", order)));
  }
  await Promise.allSettled(tasks);
}

export async function notifyStatusChange(
  order: MerchOrder,
  publicOrder: MerchOrderPublic,
  settings: StoredMerchSettings,
  statusUrl: string,
  opts: { statusChanged: boolean },
): Promise<void> {
  const tasks: Promise<unknown>[] = [];
  if (order.customer.email) tasks.push(sendEmailSafe(merchStatusEmail({ to: order.customer.email, order: publicOrder, statusUrl })));
  if (opts.statusChanged && order.status === "cancelled" && settings.webhook.url && settings.webhook.secret) {
    tasks.push(deliverWebhook(settings.webhook.url, settings.webhook.secret, webhookPayload("order.cancelled", order)));
  }
  await Promise.allSettled(tasks);
}
