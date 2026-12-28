import type { MerchColor, MerchProduct, MerchSizeChart, MerchVariant } from "@/types";
import { stableId } from "@/lib/demo";
import type { StoredMerchSettings } from "./store";

/**
 * Demo merch: primer proizvodi i partner „Primer Partner d.o.o.".
 * Slike su placeholder-i iz `scripts/generate-merch-placeholders.mjs` (`public/images/merch/crtezi/<slug>/`).
 * Cene su u para (1/100 RSD).
 */

const SEED_TIME = "2026-11-01T09:00:00.000Z";

const C = {
  crna: { key: "crna", label: "Crna", hex: "#1D1D1F" },
  bela: { key: "bela", label: "Bela", hex: "#F2F0EB" },
  maslinasta: { key: "maslinasta", label: "Maslinasta", hex: "#5B6148" },
  pescana: { key: "pescana", label: "Peščana", hex: "#CBB79A" },
  bez: { key: "bez", label: "Bež", hex: "#D8C7A6" },
} satisfies Record<string, MerchColor>;

const APPAREL_SIZES = ["S", "M", "L", "XL", "XXL"];

const tshirtChart: MerchSizeChart = {
  columns: ["Širina", "Dužina", "Rukav"],
  rows: [
    { size: "S", values: [49, 69, 20] },
    { size: "M", values: [52, 72, 21] },
    { size: "L", values: [55, 74, 22] },
    { size: "XL", values: [58, 76, 23] },
    { size: "XXL", values: [61, 78, 24] },
  ],
  note: "Mereno na ravnoj površini: širina ispod pazuha, dužina od ramena do donje ivice.",
};

const hoodieChart: MerchSizeChart = {
  columns: ["Širina", "Dužina", "Rukav"],
  rows: [
    { size: "S", values: [54, 68, 61] },
    { size: "M", values: [57, 71, 62] },
    { size: "L", values: [60, 73, 63] },
    { size: "XL", values: [63, 75, 64] },
    { size: "XXL", values: [66, 77, 65] },
  ],
  note: "Kroj je opušten. Ako si između dve veličine, uzmi manju.",
};

type VariantSeed = { color: string | null; size: string | null; stock: number | null; priceCents?: number };

function variants(slug: string, list: VariantSeed[]): MerchVariant[] {
  return list.map((v) => {
    const sku = [slug, v.color, v.size].filter(Boolean).join("-").toUpperCase();
    return {
      id: stableId("ia-merch-variant", sku),
      sku,
      color: v.color,
      size: v.size,
      stock: v.stock,
      madeToOrder: v.stock === null,
      priceCents: v.priceCents ?? null,
      active: true,
    };
  });
}

/** Sve kombinacije boja × veličina sa zalihama iz mape (`null` = po porudžbini). */
function grid(colors: string[], sizes: string[], stock: (color: string, size: string) => number | null, xxlPrice?: number): VariantSeed[] {
  return colors.flatMap((color) =>
    sizes.map((size) => ({ color, size, stock: stock(color, size), priceCents: size === "XXL" ? xxlPrice : undefined })),
  );
}

const img = (slug: string, file: string, alt: string, color: string | null = null) => ({
  url: `/images/merch/crtezi/${slug}/${file}.jpg`,
  alt,
  color,
});

function product(p: Omit<MerchProduct, "id" | "currency" | "active" | "isExample" | "updatedAt">): MerchProduct {
  return { ...p, id: stableId("ia-merch-product", p.slug), currency: "RSD", active: true, isExample: true, updatedAt: SEED_TIME };
}

export const seedMerchProducts: MerchProduct[] = [
  product({
    slug: "majica-planine",
    name: "Majica Planine",
    description: "Teška pamučna majica sa planinama iz emisije na grudima. Nosi se na putu i posle njega.",
    details: ["100% pamuk, 190 g/m²", "Sitotisak, ne puca posle pranja", "Pranje na 30 °C, naopako"],
    priceCents: 249_000,
    colors: [C.crna, C.bela, C.maslinasta],
    sizes: APPAREL_SIZES,
    variants: variants(
      "majica-planine",
      grid(
        ["crna", "bela", "maslinasta"],
        APPAREL_SIZES,
        (c, s) => (({ "crna-S": 0, "bela-XXL": 0, "maslinasta-S": 2, "maslinasta-XXL": 1 }) as Record<string, number>)[`${c}-${s}`] ?? 12,
        269_000,
      ),
    ),
    images: [
      img("majica-planine", "crna-1", "Crna majica sa grebenom planina na grudima", "crna"),
      img("majica-planine", "bela-1", "Bela majica sa grebenom planina na grudima", "bela"),
      img("majica-planine", "maslinasta-1", "Maslinasta majica sa grebenom planina na grudima", "maslinasta"),
      img("majica-planine", "detalj", "Detalj štampe: planine, sunce i put"),
    ],
    sizeChart: tshirtChart,
    sortOrder: 1,
  }),
  product({
    slug: "duks-greben",
    name: "Duks Greben",
    description: "Duks sa kapuljačom i vezenim grebenom. Topao za jutra na prevoju, dovoljno lagan za ranac.",
    details: ["80% pamuk, 20% poliester, 320 g/m²", "Vez na grudima, štampa rute na leđima", "Džep kengur, pertle bez metala"],
    priceCents: 599_000,
    colors: [C.crna, C.pescana],
    sizes: APPAREL_SIZES,
    variants: variants(
      "duks-greben",
      grid(["crna", "pescana"], APPAREL_SIZES, (c, s) => (c === "pescana" ? null : s === "M" ? 0 : 6), 629_000),
    ),
    images: [
      img("duks-greben", "crna-1", "Crni duks sa kapuljačom i vezenim grebenom", "crna"),
      img("duks-greben", "pescana-1", "Peščani duks sa kapuljačom i vezenim grebenom", "pescana"),
      img("duks-greben", "detalj", "Detalj veza: greben planina"),
    ],
    sizeChart: hoodieChart,
    sortOrder: 2,
  }),
  product({
    slug: "kacket-kompas",
    name: "Kačket Kompas",
    description: "Kačket od pranog pamuka sa vezenim kompasom. Jedna veličina, kaiš za podešavanje pozadi.",
    details: ["100% prani pamuk", "Vez na prednjoj strani", "Obim 54–60 cm, metalna kopča"],
    priceCents: 199_000,
    colors: [C.crna, C.bez],
    sizes: [],
    variants: variants("kacket-kompas", [
      { color: "crna", size: null, stock: 20 },
      { color: "bez", size: null, stock: 3 },
    ]),
    images: [
      img("kacket-kompas", "crna-1", "Crni kačket sa vezenim kompasom", "crna"),
      img("kacket-kompas", "bez-1", "Bež kačket sa vezenim kompasom", "bez"),
    ],
    sizeChart: null,
    sortOrder: 3,
  }),
  product({
    slug: "solja-logor",
    name: "Šolja Logor",
    description: "Emajlirana šolja koja preživi ranac, logorsku vatru i jutarnju kafu na prevoju.",
    details: ["Emajlirani čelik, 350 ml", "Ručno pranje", "Ne ide u mikrotalasnu"],
    priceCents: 149_000,
    colors: [C.bela],
    sizes: [],
    variants: variants("solja-logor", [{ color: "bela", size: null, stock: 30 }]),
    images: [img("solja-logor", "bela-1", "Bela emajlirana šolja sa šatorom i logorskom vatrom", "bela")],
    sizeChart: null,
    sortOrder: 4,
  }),
  product({
    slug: "poster-mapa-ruta",
    name: "Poster mapa ruta",
    description: "Mapa svih ruta iz emisije, štampana na mat papiru. Izrađuje se po porudžbini.",
    details: ["Mat papir 200 g/m²", "Bez rama", "Šalje se uvijen u tubi"],
    priceCents: 229_000,
    colors: [],
    sizes: ["30×40", "50×70"],
    variants: variants("poster-mapa-ruta", [
      { color: null, size: "30×40", stock: null },
      { color: null, size: "50×70", stock: null, priceCents: 329_000 },
    ]),
    images: [
      img("poster-mapa-ruta", "poster-1", "Poster sa mapom ruta iz emisije"),
      img("poster-mapa-ruta", "detalj", "Detalj postera: greben i trasa rute"),
    ],
    sizeChart: null,
    sortOrder: 5,
  }),
  product({
    slug: "marama-vetar",
    name: "Marama Vetar",
    description: "Višenamenska marama za vrat: od vetra na grebenu do prašine na makadamu.",
    details: ["Reciklirani poliester", "Bešavna", "Jedna veličina"],
    priceCents: 129_000,
    colors: [C.maslinasta],
    sizes: [],
    variants: variants("marama-vetar", [{ color: "maslinasta", size: null, stock: 0 }]),
    images: [img("marama-vetar", "maslinasta-1", "Maslinasta marama sa šarom planina", "maslinasta")],
    sizeChart: null,
    sortOrder: 6,
  }),
];

export const seedMerchSettings: StoredMerchSettings = {
  company: {
    name: "Primer Partner d.o.o.",
    pib: "100000000",
    mb: "20000000",
    address: "Primer ulica 1, 11000 Beograd",
    email: "porudzbine@primer-partner.test",
    phone: "+381 11 000 0000",
  },
  paymentMethods: ["cod", "partner_link", "bank_ips"],
  bank: { recipient: "Primer Partner d.o.o.", account: "160-0000000000000-00", bankName: "Primer banka a.d." },
  delivery: { priceCents: 45_000, freeOverCents: 800_000, daysMin: 2, daysMax: 4, courier: "Post Express" },
  production: { daysMin: 5, daysMax: 7 },
  returnsSummary:
    "Imaš 14 dana da odustaneš od kupovine bez objašnjenja; povraćaj i reklamacije rešava prodavac, Primer Partner d.o.o.",
  termsText: [
    "Prodavac merch proizvoda je Primer Partner d.o.o. On izrađuje, pakuje, šalje, izdaje fiskalni račun i naplaćuje.",
    "Plaćanje: pouzećem kuriru, preko linka za plaćanje koji ti pošalje prodavac, ili uplatom na račun prodavca.",
    "Odustanak: u roku od 14 dana od prijema paketa možeš da odustaneš bez navođenja razloga. Trošak vraćanja snosi kupac, osim ako je proizvod neispravan.",
    "Reklamacije: na email prodavca, sa brojem porudžbine i fotografijom. Prodavac odgovara u roku od 8 dana.",
  ].join("\n\n"),
  notifications: { email: "porudzbine@primer-partner.test", telegramChatId: null, telegramBotToken: null },
  webhook: { url: null, secret: null },
  isExample: true,
  updatedAt: SEED_TIME,
};
