/** Podaci o putovanju koji su checkout-u potrebni (serijalizovano sa servera). */
export type CheckoutTrip = {
  id: string;
  slug: string;
  title: string;
  region: string;
  coverImage: string;
};

/** Već formatirana cena (računa se na serveru preko `@/lib/pricing`). */
export type PriceInfo = {
  current: string;
  original: string | null;
  onSale: boolean;
  saleEnds: string | null;
  /** Isto bez godine („3. januara"), za usku traku sa cenom na telefonu. */
  saleEndsShort: string | null;
};
