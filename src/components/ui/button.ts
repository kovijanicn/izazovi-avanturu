// Dugmad (stil B): pun radijus. Akcenat samo na primarnom dugmetu, jedno po ekranu.

const base =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors disabled:opacity-60";

/** Primarno: amber sa crnim tekstom (isto u obe teme). */
export const btnPrimary = `${base} h-12 px-6 text-t4 bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-pressed`;

/** Sekundarno: neutralna površina. */
export const btnSecondary = `${base} h-12 px-6 text-t4 bg-fill text-ink hover:bg-fill-2 active:bg-fill-2`;

/** Veliko dugme preko cele širine (sheet). */
export const btnLarge = "h-14 w-full";

