import { env } from "@/lib/env";
import { lemonSqueezyProvider } from "./lemonsqueezy";
import { mockProvider } from "./mock";
import type { PaymentProvider } from "./provider";

export * from "./provider";

/** Aktivni provajder plaćanja prema `PAYMENT_PROVIDER` (podrazumevano `mock`). */
export function getPaymentProvider(): PaymentProvider {
  return env.PAYMENT_PROVIDER === "lemonsqueezy" ? lemonSqueezyProvider : mockProvider;
}
