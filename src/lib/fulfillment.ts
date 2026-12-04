import type { Trip } from "@/types";
import { recordPaid, recordRefunded, type OrderInput, type RecordResult } from "@/lib/db/purchases";

/**
 * Posle uplate / povraćaja: upis u bazu (idempotentno), pa mejl kupcu (samo kad se stanje promenilo).
 * Zovu ga webhook i mock checkout.
 */
export interface FulfillOptions {
  /** Email kupca (iz provajdera ili sesije); bez njega se traži u `profiles`. */
  email?: string;
  /** Origin zahteva za apsolutne linkove kad `NEXT_PUBLIC_SITE_URL` nije postavljen. */
  origin?: string;
  trip?: Trip | null;
}

export async function fulfillPaidOrder(order: OrderInput, _opts: FulfillOptions = {}): Promise<RecordResult> {
  return recordPaid(order);
}

export async function fulfillRefund(order: OrderInput, _opts: FulfillOptions = {}): Promise<RecordResult> {
  return recordRefunded(order);
}
