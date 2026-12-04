// Kodovi za popust za demo i seed.sql (PRIMER). Prave kodove pravi admin u tabeli discount_codes.
export interface DiscountCode {
  /** Velikim slovima. */
  code: string;
  percentOff: number | null;
  amountOffCents: number | null;
  /** `null` = važi za sva putovanja. */
  tripId: string | null;
  startsAt: string | null;
  endsAt: string | null;
  maxRedemptions: number | null;
  active: boolean;
  note: string | null;
}

export const seedDiscounts: DiscountCode[] = [
  {
    code: "PRVIH100",
    percentOff: 20,
    amountOffCents: null,
    tripId: null,
    startsAt: null,
    endsAt: "2027-03-01T00:00:00.000Z",
    maxRedemptions: 100,
    active: true,
    note: "Primer: prvih 100 kupaca, −20 % na sve.",
  },
  {
    code: "STARA10",
    percentOff: 10,
    amountOffCents: null,
    tripId: "7b1e9f3a-1c2d-4e5f-8a9b-000000000002",
    startsAt: null,
    endsAt: null,
    maxRedemptions: null,
    active: true,
    note: "Primer: −10 % samo za Staru planinu.",
  },
  {
    code: "JESEN2026",
    percentOff: null,
    amountOffCents: 500,
    tripId: null,
    startsAt: "2026-09-01T00:00:00.000Z",
    endsAt: "2026-11-30T23:59:59.000Z",
    maxRedemptions: null,
    active: true,
    note: "Primer: istekao kod (−5 €), za testiranje poruke.",
  },
];
