import type { MerchPartnerPublic, MerchPartnerSettingsView, MerchProduct } from "@/types";
import { merchStore, type StoredMerchSettings } from "./store";

export * from "./availability";

export function toPartnerPublic(s: StoredMerchSettings): MerchPartnerPublic {
  return {
    company: s.company,
    paymentMethods: s.paymentMethods,
    bank: s.paymentMethods.includes("bank_ips") ? s.bank : null,
    delivery: s.delivery,
    production: s.production,
    returnsSummary: s.returnsSummary,
    termsText: s.termsText,
    isExample: s.isExample,
  };
}

export function toSettingsView(s: StoredMerchSettings): MerchPartnerSettingsView {
  return {
    ...toPartnerPublic(s),
    notifications: {
      email: s.notifications.email,
      telegramChatId: s.notifications.telegramChatId,
      telegramTokenSet: Boolean(s.notifications.telegramBotToken),
    },
    webhook: { url: s.webhook.url, secretSet: Boolean(s.webhook.secret) },
    bankDraft: s.bank,
    updatedAt: s.updatedAt,
  };
}

// ───────────── funkcije za server komponente (docs/api-contract.md) ─────────────

/** Aktivni proizvodi, po `sortOrder` (ISR stranice `/merch`). */
export async function getActiveProducts(): Promise<MerchProduct[]> {
  return merchStore().listProducts();
}

/** Aktivan proizvod po slug-u ili `null`. */
export async function getProductBySlug(slug: string): Promise<MerchProduct | null> {
  return (await getActiveProducts()).find((p) => p.slug === slug) ?? null;
}

/** Javni podaci partnera (naziv firme, isporuka, plaćanje, uslovi). */
export async function getPartnerPublic(): Promise<MerchPartnerPublic> {
  return toPartnerPublic(await merchStore().getSettings());
}
