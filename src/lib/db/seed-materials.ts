// PRIMER SADRŽAJA: izmišljeni, ali realni materijali za razvoj i demo (rosa-khutor, stara-planina).
// Koordinate, cene i video id-jevi su približni / lažni. Zameniti pravim materijalima pre prodaje.
// Izvor i za supabase/seed.sql (scripts: `node supabase/generate-seed.mjs`).
import type {
  BudgetCategory,
  PackingCategory,
  PlaceKind,
  TransportMode,
  TripBudgetItem,
  TripDay,
  TripDownload,
  TripFact,
  TripModule,
  TripPackingItem,
  TripPlace,
  TripVideo,
} from "@/types";

export const EXAMPLE_NOTE = "Primer sadržaja: izmišljeni podaci za demo, zameniti pravim materijalima.";

/**
 * PDF za preuzimanje sa putanjom fajla. `storagePath` je ista u privatnom Supabase bucket-u `materials`
 * i lokalno ispod `content/materials/` (npr. `offroad-bih/kompletan-vodic.pdf`). Kupcu se ne šalje.
 */
export interface StoredDownload extends TripDownload {
  storagePath: string;
}

export interface SeedMaterials {
  tripId: string;
  slug: string;
  isExample: boolean;
  previewDay: number | null;
  mapsUrl: string | null;
  pdfPath: string | null;
  days: TripDay[];
  places: TripPlace[];
  videos: TripVideo[];
  budget: TripBudgetItem[];
  packing: TripPackingItem[];
  /** Moduli (prazno = staro putovanje: priprema, dani, ruta). */
  modules: TripModule[];
  downloads: StoredDownload[];
  comingSoonMd: string | null;
  facts: TripFact[];
}

/** Polja koja stara putovanja (bez modula) imaju prazna. */
export const NO_MODULES = { modules: [], downloads: [], comingSoonMd: null, facts: [] } satisfies Pick<
  SeedMaterials,
  "modules" | "downloads" | "comingSoonMd" | "facts"
>;

/** Stabilan UUID za seed redove: tip (4 hex), redni broj putovanja i stavke. */
const sid = (kind: string, trip: number, n: number) =>
  `7b1e9f3a-${kind}-4${String(trip).padStart(3, "0")}-8${String(n).padStart(3, "0")}-000000000000`;

export const googleMapsPoint = (lat: number, lng: number) =>
  `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(5)}%2C${lng.toFixed(5)}`;

type DayIn = [title: string, from: string, to: string, transport: TransportMode[], costEur: number, km: number | null, md: string, costNote?: string];
type PlaceIn = [name: string, kind: PlaceKind, lat: number, lng: number, day: number | null, note?: string];
type BudgetIn = [category: BudgetCategory, label: string, eur: number, day: number | null, note?: string];
type PackIn = [category: PackingCategory, label: string, essential: boolean, note?: string];

function build(
  trip: number,
  base: Omit<SeedMaterials, "days" | "places" | "videos" | "budget" | "packing" | "modules" | "downloads" | "comingSoonMd" | "facts">,
  days: DayIn[],
  places: PlaceIn[],
  videos: Omit<TripVideo, "id">[],
  budget: BudgetIn[],
  packing: PackIn[],
): SeedMaterials {
  return {
    ...base,
    ...NO_MODULES,
    days: days.map(([title, routeFrom, routeTo, transport, eur, distanceKm, descriptionMd, costNote], i) => ({
      id: sid("da70", trip, i + 1),
      dayNumber: i + 1,
      title,
      routeFrom,
      routeTo,
      transport,
      descriptionMd,
      costCents: Math.round(eur * 100),
      costNote: costNote ?? null,
      distanceKm,
      imageUrl: `/images/trips/${base.slug}/dan-${i + 1}.jpg`,
    })),
    places: places.map(([name, kind, lat, lng, dayNumber, note], i) => ({
      id: sid("91ac", trip, i + 1),
      name,
      kind,
      lat,
      lng,
      googleMapsUrl: googleMapsPoint(lat, lng),
      dayNumber,
      note: note ?? null,
    })),
    videos: videos.map((v, i) => ({ id: sid("71de", trip, i + 1), posterUrl: `/images/trips/${base.slug}/video-${i + 1}.jpg`, ...v })),
    budget: budget.map(([category, label, eur, dayNumber, note], i) => ({
      id: sid("b0d6", trip, i + 1),
      category,
      label,
      amountCents: Math.round(eur * 100),
      dayNumber,
      note: note ?? null,
    })),
    packing: packing.map(([category, label, essential, note], i) => ({
      id: sid("9ac4", trip, i + 1),
      category,
      label,
      essential,
      note: note ?? null,
    })),
  };
}

/** Trajanje puta (minuti) i kratki saveti po danu, redom od dana 1. */
type DayExtra = [durationMin: number | null, tipsMd: string | null];

function withDayExtras(m: SeedMaterials, extras: DayExtra[]): SeedMaterials {
  return {
    ...m,
    days: m.days.map((d, i) => ({ ...d, durationMin: extras[i]?.[0] ?? null, tipsMd: extras[i]?.[1] ?? null })),
  };
}

// ───────────────────────── Rosa Khutor (8 dana) ─────────────────────────
const rosaBase = build(
  1,
  {
    tripId: "7b1e9f3a-1c2d-4e5f-8a9b-000000000001",
    slug: "rosa-khutor",
    isExample: true,
    previewDay: 1,
    mapsUrl: "https://www.google.com/maps/dir/Sochi+International+Airport/Esto-Sadok/Rosa+Khutor/",
    pdfPath: null,
  },
  [
    [
      "Dolazak u Soči i voz do planine",
      "Aerodrom Soči (AER)",
      "Estosadok",
      ["plane", "train", "walk"],
      12,
      48,
      `**Primer sadržaja.** Sletanje u Adler oko podneva. Ne uzimaj taksi: sa aerodroma ide voz **„Lastočka"** direktno do stanice Roza Hutor (oko 50 minuta).

- Kartu kupi na automatu u holu stanice, plaća se karticom.
- Sedi na **desnu stranu** voza: put ide uz reku Mzimtu i kroz kanjon.
- Od stanice do smeštaja u Estosadoku ima 10 minuta pešice preko pešačkog mosta.

Uveče: prošetaj kejom do sela Rosa Khutor i kupi ski pas za sutra online (jeftinije nego na šalteru).`,
      "Voz + večera",
    ],
    [
      "Rosa Khutor: zagrevanje na plavim stazama",
      "Estosadok",
      "Rosa Plato (1.170 m)",
      ["walk", "cable_car", "ski"],
      58,
      null,
      `Prvi dan je za navikavanje. Gondola **Olimpija** vodi do Rosa Plato, gde su široke plave staze.

- Opremu iznajmi uveče pre, u radnji kod donje stanice: ujutru je red.
- Ručak na platou: stolovaja „Pjat'" ima supu i drugo jelo za oko 8 €.
- Poslednja vožnja nadole je u 16:30; ne čekaj zadnji minut.`,
    ],
    [
      "Rosa Peak i crvene staze",
      "Rosa Plato",
      "Rosa Peak (2.320 m)",
      ["cable_car", "ski"],
      55,
      null,
      `Penjanje do vrha **Rosa Peak**. Kad je vedro, vidi se Crno more.

- Krećemo prvom gondolom (8:30), pre gužve.
- Staza **„Nevidimka"** je najlepša crvena: duga, široka, uređena svako jutro.
- Snimak ovog dana je u video lekciji 2, od 06:10.`,
    ],
    [
      "Gazprom Laura: šuma i noćno skijanje",
      "Estosadok",
      "Gazprom Laura",
      ["bus", "cable_car", "ski"],
      62,
      9,
      `Besplatan šatl autobus vozi iz Estosadoka do Laure na svakih 20 minuta.

- Laura ima staze kroz šumu: zaštićene od vetra, dobre kad je magla gore.
- Uveče je otvoreno noćno skijanje na jednoj stazi (do 22:00).
- Posle: bazen sa pogledom na Kavkaz u kompleksu Laura (ulaz oko 15 €).`,
    ],
    [
      "Dan odmora: Krasnaja Poljana i Olimpijski park",
      "Estosadok",
      "Olimpijski park, Adler",
      ["train", "walk"],
      20,
      45,
      `Noge traže pauzu. Vozom do mora i nazad za jedan dan.

- Olimpijski park: šetnja oko stadiona Fišt i ledenih dvorana, besplatno.
- Ručak na obali u Adleru: pržena barabulja i hačapuri.
- Nazad poslednjim vozom oko 21:00.`,
    ],
    [
      "Krasnaja Poljana (Gornaja karusel')",
      "Estosadok",
      "Gornaja karusel' (2.200 m)",
      ["bus", "cable_car", "ski"],
      55,
      6,
      `Treći ski centar: manje ljudi, strmije staze.

- Kombinovani pas važi i ovde (proveri na kasi da li je uključen).
- Najbolji sneg je na severnim stazama posle 11h.
- Ako se okrene vreme, gondole se zatvaraju: prati kanal centra na Telegramu.`,
    ],
    [
      "Freeride dan uz vodiča (opciono)",
      "Rosa Khutor",
      "Kanjon Psekhako",
      ["cable_car", "ski"],
      85,
      null,
      `Za iskusne: pola dana van staza sa licenciranim vodičem i lavinskom opremom.

- Vodiča zakaži dan ranije u ski školi na Rosa Platou.
- Bez vodiča **ne idi** van obeleženih staza: lavinska opasnost je realna.
- Ako ne voziš van staza, ponovi omiljene staze sa dana 3.`,
      "Vodič podeljen na 4 osobe",
    ],
    [
      "Povratak kući",
      "Estosadok",
      "Aerodrom Soči (AER)",
      ["train", "plane"],
      4,
      48,
      `Opremu vrati veče ranije. Jutarnja „Lastočka" stiže na aerodrom za 50 minuta.

- Kreni najmanje 3 sata pre leta: kontrola na ulazu u aerodrom ume da traje.
- Suveniri: čaj iz Krasnodarskog kraja i med sa planine, bolje cene u selu nego na aerodromu.`,
    ],
  ],
  [
    ["Aerodrom Soči (AER)", "transport", 43.44989, 39.95663, 1, "Voz Lastočka kreće iz terminala, oznaka Аэроэкспресс."],
    ["Železnička stanica Roza Hutor", "transport", 43.66542, 40.28713, 1],
    ["Apartmani u Estosadoku (primer)", "sleep", 43.68693, 40.25221, 1, "Oko 16 € po osobi po noći u četvorokrevetnom apartmanu."],
    ["Kej u selu Rosa Khutor", "sight", 43.66981, 40.29748, 1],
    ["Gondola Olimpija (donja stanica)", "transport", 43.66762, 40.29531, 2],
    ["Rosa Plato", "activity", 43.65113, 40.31602, 2],
    ["Stolovaja na Rosa Platou", "food", 43.65021, 40.31455, 2, "Supa + drugo jelo oko 8 €."],
    ["Rosa Peak", "viewpoint", 43.61839, 40.28833, 3, "Najviša tačka: 2.320 m."],
    ["Staza Nevidimka", "activity", 43.63402, 40.30120, 3],
    ["Gazprom Laura", "activity", 43.69012, 40.25803, 4],
    ["Bazen sa pogledom (Laura)", "activity", 43.69201, 40.26412, 4],
    ["Olimpijski park", "sight", 43.40553, 39.95512, 5],
    ["Stadion Fišt", "sight", 43.40235, 39.95607, 5],
    ["Gornaja karusel'", "activity", 43.68471, 40.21152, 6],
    ["Kanjon Psekhako", "nature", 43.63950, 40.33800, 7, "Samo uz vodiča."],
    ["Radnja za iznajmljivanje opreme (primer)", "shop", 43.66810, 40.29490, null],
  ],
  [
    {
      title: "Kako stići od aerodroma do staza za 4\u00a0€",
      provider: "youtube",
      videoId: "primer00001",
      durationSec: 412,
      chapters: [
        { startSec: 0, title: "Uvod" },
        { startSec: 48, title: "Automat za karte" },
        { startSec: 190, title: "Voz Lastočka" },
        { startSec: 330, title: "Do smeštaja pešice" },
      ],
      dayNumber: 1,
    },
    {
      title: "Rosa Peak: najlepše staze i gde ručati",
      provider: "youtube",
      videoId: "primer00002",
      durationSec: 845,
      chapters: [
        { startSec: 0, title: "Prva gondola" },
        { startSec: 370, title: "Staza Nevidimka" },
        { startSec: 640, title: "Ručak na vrhu" },
      ],
      dayNumber: 3,
    },
    {
      title: "Ski pas online: korak po korak",
      provider: "youtube",
      videoId: "primer00003",
      durationSec: 296,
      chapters: [
        { startSec: 0, title: "Sajt i nalog" },
        { startSec: 120, title: "Koji pas uzeti" },
        { startSec: 230, title: "Preuzimanje karte" },
      ],
      dayNumber: null,
    },
  ],
  [
    ["transport", "Let Beograd–Soči, povratna (rezervisano 2 meseca ranije)", 170, null, "Cena varira; prati akcije na sajtu prevoznika."],
    ["transport", "Voz Lastočka, aerodrom ↔ planina i do mora", 8, null],
    ["accommodation", "Apartman u Estosadoku, 7 noći (4 osobe)", 112, null, "16 € po osobi po noći."],
    ["tickets", "Ski pas, 5 dana (kupljen online)", 140, null],
    ["gear", "Iznajmljivanje skija i pancerica, 5 dana", 40, null],
    ["food", "Hrana: stolovaje i supermarket, 8 dana", 50, null],
  ],
  [
    ["documents", "Pasoš (važi još 6 meseci)", true],
    ["documents", "Putno zdravstveno osiguranje sa pokrićem za skijanje", true],
    ["documents", "Gotovina u rubljama za prve troškove", true, "Strane kartice često ne rade; proveri pre puta."],
    ["clothes", "Ski jakna i pantalone", true],
    ["clothes", "Termo veš, 2 kompleta", true],
    ["clothes", "Ski čarape, 3 para", false],
    ["gear", "Ski naočare i kaciga", true, "Kaciga se može iznajmiti."],
    ["gear", "Rukavice + rezervne", false],
    ["tech", "Punjač i adapter (tip C/F, kao kod nas)", false],
    ["tech", "Power bank", false, "Na −12 °C telefon brzo prazni bateriju."],
    ["health", "Krema sa SPF 50 i balzam za usne", true],
    ["health", "Lekovi koje redovno piješ", true],
  ],
);

// ───────────────────────── Stara planina (4 dana) ─────────────────────────
const rosa = withDayExtras(rosaBase, [
  [
    80,
    `- Pasoš i kartica za voz neka budu u džepu jakne, ne u koferu.
- Na aerodromu podigni malo rubalja na bankomatu: na stanici ne primaju svi kartice.
- Voz zna da bude pun: ako nosiš skije, uđi na prva vrata vagona.`,
  ],
  [
    20,
    `- Prvi sat vozi samo plave staze, čak i ako inače voziš crvene: sneg je drugačiji nego kod nas.
- Krema za sunce i na oblačan dan; na snegu se izgori za sat vremena.
- Fotografiši tablu sa mapom staza na donjoj stanici gondole.`,
  ],
  [
    45,
    `- Na vrhu je i do 10 stepeni hladnije nego u selu: ponesi kapu ispod kacige i rezervne rukavice.
- Ako je magla gore, ostani na platou; vrh ne beži, probaj sutra.
- Pij vodu: na visini se brže dehidrira.`,
  ],
  [
    35,
    `- Šatl kreće sa stanice kod pešačkog mosta; prvi polazak je u 8:00.
- Za noćno skijanje treba posebna karta, kupi je na kasi Laure posle 16h.
- **Kupaći** ponesi od kuće: na bazenu ga prodaju trostruko skuplje.`,
  ],
  [
    50,
    `- Kupi povratnu kartu odmah ujutru: poslednji vozovi se brzo pune.
- U Olimpijski park uđi sa strane mora, kraća je šetnja od stanice.
- Ponesi lakšu jaknu: dole na moru je i zimi oko 12 °C.`,
  ],
  [
    25,
    `- Proveri na kasi da li tvoj pas važi i ovde pre nego što kreneš gore.
- Severne staze su ledene ujutru; kreni posle 11h kad sunce omekša sneg.
- Kanal centra na Telegramu javlja zatvaranje gondola, uključi obaveštenja.`,
  ],
  [
    30,
    `- Bez lavinske opreme i vodiča **ne izlazi** van obeleženih staza.
- Dogovori cenu vodiča unapred i podeli je na grupu od 4.
- Pojedi nešto toplo pre polaska: freeride troši duplo više snage.`,
  ],
  [
    80,
    `- Spakuj se veče ranije, a opremu vrati do 20h u radnji.
- Do aerodroma računaj 3 sata pre leta: kontrola na ulazu ume da potraje.
- Med i čaj kupi u selu, na aerodromu su duplo skuplji.`,
  ],
]);

const staraPlaninaBase = build(
  2,
  {
    tripId: "7b1e9f3a-1c2d-4e5f-8a9b-000000000002",
    slug: "stara-planina",
    isExample: true,
    previewDay: 1,
    mapsUrl: "https://www.google.com/maps/dir/Beograd/Pirot/Dojkinci/Babin+Zub/",
    pdfPath: null,
  },
  [
    [
      "Beograd → Pirot → Dojkinci",
      "Beograd",
      "Dojkinci",
      ["car"],
      28,
      330,
      `**Primer sadržaja.** Krećemo rano, autoputem do Pirota (oko 3 sata), pa uskim asfaltom uz Visočicu do Dojkinaca.

- U Pirotu stani na pijacu: **pirotski kačkavalj** i peglana kobasica za put.
- Od Pirota do Dojkinaca ima 35 km, ali vožnja traje sat vremena: krivine i stoka na putu.
- Smeštaj u etno kući; domaćini spremaju večeru ako javiš dan ranije.

Uveče: šetnja kroz selo, kamene kuće sa crvenim krovovima i potpuno tiho nebo.`,
      "Gorivo podeljeno na 2 + večera",
    ],
    [
      "Vodopad Tupavica i Arbinje",
      "Dojkinci",
      "Vodopad Tupavica",
      ["walk"],
      15,
      14,
      `Najlakši od tri pešačka dana: makadamom i stazom kroz bukovu šumu do **Tupavice**.

- Kamen ispod vodopada je klizav (mahovina): obavezno patike sa dobrim đonom.
- Kupanje je moguće u julu i avgustu, voda je hladna.
- Na povratku skreni do vidikovca iznad Dojkinačke reke.`,
    ],
    [
      "Uspon na Midžor (2.169 m)",
      "Babin zub",
      "Midžor",
      ["car", "walk"],
      22,
      18,
      `Najviši vrh Srbije. Kolima do Babinog zuba, pa grebenom do Midžora i nazad.

- Krenuti najkasnije u 8h: popodne se često navuku oblaci i grmljavina.
- Staza je markirana, ali je na grebenu vetar jak: vetrovka obavezno.
- Vrh je na granici sa Bugarskom; ne prelazi na drugu stranu, ima graničnih patrola.
- Vode nema usput: ponesi bar 2 litra po osobi.`,
    ],
    [
      "Vodopad Kopren i povratak",
      "Dojkinci",
      "Beograd",
      ["walk", "car"],
      25,
      345,
      `Kratka jutarnja tura do **Koprena** (jedan od najviših vodopada u Srbiji), pa ručak i polazak kući.

- Do Koprena ide lakša staza od Ponora (oko 2 h u jednom pravcu).
- Ručak: jagnjetina ispod sača u Senokosu, poručiti dan ranije.
- Na povratku izbegni petak popodne na autoputu kod Niša.`,
    ],
  ],
  [
    ["Pirotska pijaca", "food", 43.15318, 22.58602, 1, "Kačkavalj i peglana kobasica."],
    ["Etno kuća u Dojkincima (primer)", "sleep", 43.24961, 22.77412, 1, "Oko 15 € po osobi sa doručkom."],
    ["Selo Dojkinci", "sight", 43.24815, 22.77155, 1],
    ["Vodopad Tupavica", "nature", 43.27341, 22.75403, 2],
    ["Vidikovac iznad Dojkinačke reke", "viewpoint", 43.26112, 22.76690, 2],
    ["Babin zub", "transport", 43.37301, 22.61598, 3, "Parking kod hotela, odavde počinje staza."],
    ["Midžor", "viewpoint", 43.39628, 22.67768, 3, "2.169 m, najviši vrh Srbije."],
    ["Vodopad Kopren", "nature", 43.33150, 22.79020, 4],
    ["Senokos", "food", 43.20642, 22.74203, 4, "Jagnjetina ispod sača, poručiti dan ranije."],
  ],
  [
    {
      title: "Midžor: ceo uspon za 9 minuta",
      provider: "youtube",
      videoId: "primer00004",
      durationSec: 548,
      chapters: [
        { startSec: 0, title: "Babin zub, parking" },
        { startSec: 150, title: "Greben" },
        { startSec: 420, title: "Vrh i pogled" },
      ],
      dayNumber: 3,
    },
    {
      title: "Tupavica i Kopren: kako do vodopada",
      provider: "youtube",
      videoId: "primer00005",
      durationSec: 377,
      chapters: [
        { startSec: 0, title: "Tupavica" },
        { startSec: 205, title: "Kopren" },
      ],
      dayNumber: null,
    },
  ],
  [
    ["transport", "Gorivo Beograd–Dojkinci–Beograd (podeljeno na 2)", 20, null],
    ["accommodation", "Etno kuća, 3 noći sa doručkom", 45, null, "15 € po osobi po noći."],
    ["food", "Večere, ručak u Senokosu i namirnice", 25, null],
  ],
  [
    ["documents", "Lična karta", true, "Vrh je uz granicu; nosi dokument."],
    ["clothes", "Planinarske cipele (razgažene)", true],
    ["clothes", "Vetrovka i topli sloj, i leti", true],
    ["clothes", "Kapa i rukavice za greben", false],
    ["gear", "Ranac 20–30 l", true],
    ["gear", "Boca/kesa za vodu, 2 l po osobi", true],
    ["gear", "Štapovi za hodanje", false],
    ["tech", "Offline mapa (preuzeta pre puta)", true, "Signal je slab posle Pirota."],
    ["health", "Krema za sunce i komarce", false],
    ["health", "Mala apoteka (flasteri za žuljeve)", true],
  ],
);

const staraPlanina = withDayExtras(staraPlaninaBase, [
  [
    300,
    `- Natoči gorivo u Pirotu: posle njega pumpe nema do Dojkinaca.
- Na uskom putu uz Visočicu vozi polako i trubni pred krivinom.
- Javi domaćinima vreme dolaska; signal se gubi pola sata pre sela.`,
  ],
  [
    240,
    `- Patike sa dobrim đonom su obavezne: kamen kod vodopada je klizav.
- Ponesi užinu i vodu, usput nema prodavnice.
- Kreni pre 9h da bi bio sam kod vodopada.`,
  ],
  [
    360,
    `- Pogledaj prognozu veče pre: ako je najavljena grmljavina, odloži uspon.
- Najmanje 2 litra vode po osobi i vetrovka, i kad je dole toplo.
- Ostani na markiranoj stazi, greben je granica sa Bugarskom.`,
  ],
  [
    480,
    `- Do Koprena kreni rano da bi stigao na ručak do 14h.
- Jagnjetinu u Senokosu poruči dan ranije, inače je nema.
- Za povratak izbegni petak popodne kod Niša; najbolje je krenuti do 16h.`,
  ],
]);



// ───────────────────────── Offroad BiH (Sarajevo → Mostar), PRAVI SADRŽAJ ─────────────────────────
// Struktura i tekstovi iz sesije za sadržaj. Moduli 00–06.2; dani 3–8 stižu kasnije (samo novi moduli u nizu).
//
// GDE SE UNOSI ŠTA KAD STIGNE:
// - Video: `video.videoId` modula (Bunny Stream GUID; za besplatni modul 00 YouTube id). `null` = „Video stiže uskoro".
// - GPX / oprema: `links[].url` (`null` = link se kupcu ne prikazuje).
// - PDF: fajl na `content/materials/<storagePath>` (lokalno) i u Supabase bucket-u `materials/<storagePath>`.
//   Placeholder-i: `node scripts/generate-material-placeholders.mjs`. Ime pri preuzimanju je `fileName`.

const OFFROAD_ID = "7b1e9f3a-1c2d-4e5f-8a9b-000000000006";
/** Fotografije iz emisije (uvoz: `node scripts/import-media.mjs`, vidi docs/media.md). */
const OFFROAD_IMAGES = "/images/trips/offroad-bih";

/** „7:25" → 445 sekundi. */
const mmss = (s: string) => {
  const [m, sec] = s.split(":").map(Number);
  return m * 60 + sec;
};

const offroadDownloads: StoredDownload[] = [
  { id: "vodic", title: "Kompletan vodič", fileName: "Blueprint - Offroad BiH - kompletan vodic.pdf", storagePath: "offroad-bih/kompletan-vodic.pdf", sizeBytes: null },
  { id: "checklista", title: "Checklista za pakovanje", fileName: "Checklista za pakovanje.pdf", storagePath: "offroad-bih/checklista-za-pakovanje.pdf", sizeBytes: null },
  { id: "dan-1", title: "Dan 1: Sarajevo – Igman – Bjelašnica", fileName: "Dan 1 - Sarajevo - Igman - Bjelašnica.pdf", storagePath: "offroad-bih/dan-1.pdf", sizeBytes: null },
  {
    id: "dan-2",
    title: "Dan 2: Bjelašnica – Lukomir – Čuhovići – Blace",
    fileName: "Dan 2 - Bjelašnica - Lukomir - Čuhovići - Blace.pdf",
    storagePath: "offroad-bih/dan-2.pdf",
    sizeBytes: null,
  },
];

type ModuleIn = Omit<TripModule, "sortOrder" | "video" | "descriptionMd"> & { duration: string; md: string; provider?: "youtube" | "bunny" };

const offroadModules: TripModule[] = (
  [
    { id: "00_uvod", number: "00", label: "Uvod", title: "Dobrodošli", md: "Ko smo, šta je ova tura i kako da koristite vodič.", group: "prep", duration: "0:49", attachmentId: null, links: [], freePreview: true, dayNumber: null, provider: "youtube" },
    {
      id: "01_osnovne_informacije", number: "01", label: "Poglavlje 1", title: "Osnovne informacije",
      md: "Dužina, trajanje, težina, potrebno vozilo i najbolji period. Ispod videa: GPX cele rute.",
      group: "prep", duration: "3:00", attachmentId: null, links: [{ kind: "gpx", title: "GPX cele rute", url: null }], freePreview: false, dayNumber: null,
    },
    {
      id: "02_vozilo", number: "02", label: "Poglavlje 2", title: "Vozilo i mehanika",
      md: "Šta vozilo mora da ima i šta da proverite pre polaska.",
      group: "prep", duration: "7:25", attachmentId: null, links: [{ kind: "gear", title: "Preporučena oprema za vozilo", url: null }], freePreview: false, dayNumber: null,
    },
    {
      id: "03_odeca_i_kamp_oprema", number: "03", label: "Poglavlje 3", title: "Odeća i oprema za kampovanje",
      md: "Slojevi odeće, obuća, šator, vreća, lampa i drva.",
      group: "prep", duration: "8:37", attachmentId: "checklista", links: [{ kind: "gear", title: "Preporučena kamp oprema", url: null }], freePreview: false, dayNumber: null,
    },
    {
      id: "04_kuhinja_hrana_voda", number: "04", label: "Poglavlje 4", title: "Kuhinja, hrana i voda",
      md: "Minimalna kuhinja, gas, voda, snabdevanje i pravila za vatru.",
      group: "prep", duration: "4:57", attachmentId: null, links: [], freePreview: false, dayNumber: null,
    },
    {
      id: "05_bezbednost", number: "05", label: "Poglavlje 5", title: "Bezbednost na ruti",
      md: "Lekovi i prva pomoć, higijena, komunikacija, offline mape, mine i divljina.",
      group: "prep", duration: "6:01", attachmentId: null, links: [], freePreview: false, dayNumber: null,
    },
    {
      id: "06_ruta_uvod", number: "06", label: "Poglavlje 6", title: "Ruta dan po dan",
      md: "Kako su organizovani dani i GPX fajlovi za svaki dan.",
      group: "route", duration: "0:51", attachmentId: null, links: [], freePreview: false, dayNumber: null,
    },
    {
      id: "06_dan_1", number: "06.1", label: "Dan 1", title: "Sarajevo – Igman – Bjelašnica",
      md: "52 km · start u Sarajevu, uspon preko Igmana, noćenje kod Kuće spasa.",
      group: "route", duration: "2:42", attachmentId: "dan-1", links: [{ kind: "gpx", title: "GPX – Dan 1", url: null }], freePreview: false, dayNumber: 1,
    },
    {
      id: "06_dan_2", number: "06.2", label: "Dan 2", title: "Bjelašnica – Lukomir – Čuhovići – Blace",
      md: "87 km · vrh Bjelašnice, Edelweiss, Lukomir, Čuhovići i Blace.",
      group: "route", duration: "6:30", attachmentId: "dan-2", links: [{ kind: "gpx", title: "GPX – Dan 2", url: null }], freePreview: false, dayNumber: 2,
    },
  ] satisfies ModuleIn[]
).map(({ duration, md, provider, ...m }, i) => ({
  ...m,
  descriptionMd: md,
  video: { provider: provider ?? "bunny", videoId: null, durationSec: mmss(duration) },
  sortOrder: i,
  // Sličica: kadar iz emisije (modul-00..06.jpg); moduli dana koriste fotografiju svog dana.
  posterUrl: m.dayNumber ? `${OFFROAD_IMAGES}/dan-${m.dayNumber}.jpg` : `${OFFROAD_IMAGES}/modul-${m.number}.jpg`,
}));

const offroad: SeedMaterials = {
  tripId: OFFROAD_ID,
  slug: "offroad-bih",
  isExample: false,
  previewDay: null,
  mapsUrl: null,
  pdfPath: null,
  days: [
    {
      id: sid("da70", 6, 1),
      dayNumber: 1,
      title: "Sarajevo – Igman – Bjelašnica",
      routeFrom: "Sarajevo",
      routeTo: "Bjelašnica",
      transport: ["car"],
      descriptionMd: "Start u Sarajevu, uspon preko Igmana, noćenje kod Kuće spasa.",
      costCents: 0,
      costNote: null,
      distanceKm: 52,
      durationMin: null,
      tipsMd: null,
      imageUrl: `${OFFROAD_IMAGES}/dan-1.jpg`,
    },
    {
      id: sid("da70", 6, 2),
      dayNumber: 2,
      title: "Bjelašnica – Lukomir – Čuhovići – Blace",
      routeFrom: "Bjelašnica",
      routeTo: "Blace",
      transport: ["car"],
      descriptionMd: "Vrh Bjelašnice, Edelweiss, Lukomir, Čuhovići i Blace.",
      costCents: 0,
      costNote: null,
      distanceKm: 87,
      durationMin: null,
      tipsMd: null,
      imageUrl: `${OFFROAD_IMAGES}/dan-2.jpg`,
    },
  ],
  places: [],
  videos: [],
  budget: [],
  packing: [],
  modules: offroadModules,
  downloads: offroadDownloads,
  comingSoonMd: "Dani 3–8 (Treskavica, Kalinovik, Zelengora, Velež … do Mostara): video i PDF stižu uskoro, kao dopuna ovog vodiča.",
  facts: [
    { title: "Ukupna dužina", value: "530 km", note: "Sarajevo → Mostar" },
    { title: "Van asfalta", value: "70%", note: "makadam, bez skretanja sa puta" },
    { title: "Trajanje", value: "6–8 dana", note: "našim tempom: 8 dana" },
    { title: "Težina", value: "Laka", note: "pogodna za početnike" },
    { title: "Vozilo", value: "4×4", note: "blokade diferencijala nisu potrebne" },
    { title: "Sezona", value: "maj – sept.", note: "najstabilnije: jun – avgust" },
  ],
};

export const seedMaterials: SeedMaterials[] = [rosa, staraPlanina, offroad];
