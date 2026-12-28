// Seed podaci: koriste se kad Supabase nije podešen (lokalni razvoj) i kao izvor za supabase/seed.sql.
import type { Trip, TripTrailer } from "@/types";

const img = (slug: string, galleryCount = 3) => ({
  coverImage: `/images/trips/${slug}/cover.jpg`,
  gallery: Array.from({ length: galleryCount }, (_, i) => `/images/trips/${slug}/gallery-${i + 1}.jpg`),
});

/**
 * Akcija na Rosa Khutor traje 30 dana od 04.12.2026, do kraja 3. januara 2027. po beogradskom vremenu.
 * Zimi je Beograd UTC+1, pa je 23:59:59 u Beogradu 22:59:59Z.
 */
export const SEED_SALE_ENDS_AT = "2027-01-03T22:59:59.000Z";

/**
 * ─── NAJAVA ZA offroad-bih ───────────────────────────────────────────────────────────────
 * Pravi snimci iz emisije, uvezeni sa `node scripts/import-media.mjs` (vidi docs/media.md).
 * Petlja za hero je isečena bez pretapanja iz/u crno i bez završnog natpisa (inače bi hero
 * „trepnuo" kroz crno na svakom krugu). Posle izmene: `node --experimental-strip-types supabase/generate-seed.mjs`.
 */
// ISKLJUČENO dok ne stigne nova montaža (fajlovi nisu na sajtu). Kad stignu, umesto null:
// { loopSrc: "/video/offroad-bih/trailer-loop-720.mp4", fullSrc: "/video/offroad-bih/trailer-1080.mp4",
//   verticalSrc: "/video/offroad-bih/trailer-vertical-1080.mp4", poster: "/video/offroad-bih/trailer-poster.jpg" }
const OFFROAD_TRAILER: TripTrailer | null = null;

export const seedTrips: Trip[] = [
  {
    id: "7b1e9f3a-1c2d-4e5f-8a9b-000000000006",
    slug: "offroad-bih",
    title: "Offroad BiH",
    region: "Sarajevo → Mostar",
    country: "Bosna i Hercegovina",
    dateLabel: "6–8 dana · 530 km",
    ...img("offroad-bih", 6),
    summary:
      "530 km od Sarajeva do Mostara, 70% makadamom. Laka ruta za početnike sa 4×4 vozilom, bez blokada diferencijala.",
    descriptionMd: `## Sarajevo → Mostar, van asfalta

Ruta od 530 km, od čega je 70% makadam, bez skretanja sa puta. Laka je i pogodna za početnike; potrebno je 4×4 vozilo, blokade diferencijala nisu potrebne. Našim tempom traje 8 dana, a može i za 6.`,
    includes: [
      "9 videa: uvod, 6 poglavlja i Dan 1–2",
      "4 PDF-a za preuzimanje i štampu",
      "GPX fajlovi rute",
      "Spisak preporučene opreme",
      "Dani 3–8 stižu kao dopuna",
    ],
    agencyPriceCents: 0,
    diyBudgetCents: 0,
    priceCents: 3900,
    salePriceCents: null,
    saleEndsAt: null,
    currency: "EUR",
    stats: [
      { icon: "distance", value: "530 km", label: "Ukupna dužina" },
      { icon: "terrain", value: "70% van asfalta", label: "Van asfalta" },
      { icon: "days", value: "6–8 dana", label: "Trajanje" },
      { icon: "vehicle", value: "4×4", label: "Vozilo" },
    ],
    youtubeUrl: null,
    sortOrder: 0,
    trailer: OFFROAD_TRAILER,
  },
  {
    id: "7b1e9f3a-1c2d-4e5f-8a9b-000000000001",
    slug: "rosa-khutor",
    title: "Rosa Khutor",
    region: "Krasnodar",
    country: "Rusija",
    dateLabel: "8 dana · 3 ski centra",
    ...img("rosa-khutor"),
    summary:
      "Skijanje na olimpijskim stazama iznad Crnog mora, za manje od cene jednog vikenda u Alpima.",
    descriptionMd: `## Kavkaz na skijama

Rosa Khutor, Gazprom Laura i Krasnaja Poljana: tri ski centra iznad Sočija, izgrađena za Zimske olimpijske igre 2014. Snimali smo osam dana i prošli sve što vredi.

### Šta je u blueprintu
- **Ruta dan po dan**: kojim redom ići na centre da izbegneš gužve na žičarama.
- **Ski pasovi**: kako kupiti online i uštedeti do 30%.
- **Smeštaj**: Estosadok umesto Rosa Khutor sela, isti pristup stazama za pola cene.
- **Prevoz**: aerodrom Soči → Krasnaja Poljana vozom „Lastočka" za nekoliko evra.

### Za koga je
Za skijaše srednjeg nivoa naviše. Početnici imaju odlične plave staze na Rosa Plato.`,
    includes: [
      "Ruta za 8 dana sa mapama (GPX)",
      "Spisak smeštaja sa cenama i kontaktima",
      "Vodič za ski pasove i iznajmljivanje opreme",
      "Neobjavljeni snimci sa staza",
      "Budžet tabela (Google Sheets)",
    ],
    agencyPriceCents: 240000,
    diyBudgetCents: 52000,
    priceCents: 4900,
    salePriceCents: 2900,
    saleEndsAt: SEED_SALE_ENDS_AT,
    currency: "EUR",
    stats: [
      { icon: "altitude", value: "2.320 m", label: "Najviša tačka" },
      { icon: "temperature", value: "−12 °C", label: "Prosečna temperatura" },
      { icon: "snow", value: "77 km", label: "Ukupna dužina staza" },
      { icon: "budget", value: "520 €", label: "Budžet samostalno" },
    ],
    youtubeUrl: null,
    sortOrder: 1,
    trailer: null,
  },
  {
    id: "7b1e9f3a-1c2d-4e5f-8a9b-000000000002",
    slug: "stara-planina",
    title: "Stara planina",
    region: "Istočna Srbija",
    country: "Srbija",
    dateLabel: "4 dana · Babin zub i Midžor",
    ...img("stara-planina"),
    summary:
      "Najviši vrh Srbije, vodopadi Tupavica i Pilj i sela u kojima vreme stoji. Vikend za koji ti ne treba pasoš.",
    descriptionMd: `## Krov Srbije

Četiri dana po Staroj planini: uspon na Midžor (2.169 m), vodopadi Tupavica i Kopren, selo Dojkinci i noćenje u etno kući.

### Šta je u blueprintu
- **Staze**: tri pešačke rute sa GPX tragovima i težinom.
- **Smeštaj**: etno kuće u Dojkincima i Senokosu.
- **Hrana**: gde se jede jagnjetina ispod sača i pirotski kačkavalj.
- **Kada ići**: jun–septembar za vodopade, januar–mart za skijanje na Babinom zubu.`,
    includes: [
      "Tri pešačke rute (GPX)",
      "Spisak etno smeštaja",
      "Lista opreme za planinu",
      "Budžet tabela",
    ],
    agencyPriceCents: 38000,
    diyBudgetCents: 9000,
    priceCents: 2900,
    salePriceCents: null,
    saleEndsAt: null,
    currency: "EUR",
    stats: [
      { icon: "altitude", value: "2.169 m", label: "Najviša tačka" },
      { icon: "distance", value: "54 km", label: "Pešačenje ukupno" },
      { icon: "days", value: "4 dana", label: "Trajanje" },
      { icon: "budget", value: "90 €", label: "Budžet samostalno" },
    ],
    youtubeUrl: null,
    sortOrder: 2,
    trailer: null,
  },
  {
    id: "7b1e9f3a-1c2d-4e5f-8a9b-000000000003",
    slug: "balkanski-road-trip",
    title: "Durmitor i Sutjeska",
    region: "Bosna i Hercegovina · Crna Gora",
    country: "Balkan",
    dateLabel: "9 dana · 2 zemlje",
    ...img("balkanski-road-trip"),
    summary:
      "Autom od Višegrada do Kotora: Sutjeska, Durmitor, kanjon Tare i Boka. Najlepši putevi regiona u jednoj ruti.",
    descriptionMd: `## Road trip kroz kanjone

Devet dana, 1.240 km i dve granice. Krećemo iz Beograda preko Višegrada, kroz Nacionalni park Sutjeska do Durmitora, pa spuštamo serpentinama do Boke kotorske.

### Šta je u blueprintu
- **Ruta**: dnevne etape sa vremenom vožnje i stajalištima za fotografisanje.
- **Granice**: koji prelazi su najbrži i šta ti treba za auto (zeleni karton).
- **Rafting na Tari**: provereni kampovi i realne cene.
- **Smeštaj**: brvnare na Žabljaku, apartmani u Perastu.`,
    includes: [
      "Ruta 1.240 km po etapama (Google Maps + GPX)",
      "Vodič za granične prelaze",
      "Spisak kampova za rafting",
      "Smeštaj sa cenama",
      "Budžet tabela za 2 osobe",
    ],
    agencyPriceCents: 140000,
    diyBudgetCents: 32000,
    priceCents: 3900,
    salePriceCents: null,
    saleEndsAt: null,
    currency: "EUR",
    stats: [
      { icon: "distance", value: "1.240 km", label: "Ukupna kilometraža" },
      { icon: "countries", value: "2 zemlje", label: "Broj zemalja" },
      { icon: "days", value: "9 dana", label: "Trajanje" },
      { icon: "budget", value: "320 €", label: "Budžet samostalno" },
    ],
    youtubeUrl: null,
    sortOrder: 3,
    trailer: null,
  },
  {
    id: "7b1e9f3a-1c2d-4e5f-8a9b-000000000004",
    slug: "gruzija-kazbegi",
    title: "Kazbegi i Svaneti",
    region: "Kavkaz",
    country: "Gruzija",
    dateLabel: "12 dana · Tbilisi – Mestia",
    ...img("gruzija-kazbegi"),
    summary:
      "Kule Svanetije, crkva Gergeti ispod Kazbeka i vino iz kvevrija. Gruzija bez agencije, maršrutkom i pešice.",
    descriptionMd: `## Gruzija od grada do glečera

Dvanaest dana od Tbilisija preko Gruzijskog vojnog puta do Kazbegija, pa noćnim vozom do Zugdidija i maršrutkom do Mestije u Svanetiji.

### Šta je u blueprintu
- **Prevoz**: maršrutke, noćni voz i deljeni taksiji, sa cenama u larima.
- **Treking**: Mestia → Ušguli u 4 dana, sa gostinskim kućama na svakoj etapi.
- **Vino**: tri porodične vinarije u Kahetiji koje primaju goste.
- **Novac i SIM**: šta platiti karticom, a za šta ti treba keš.`,
    includes: [
      "Ruta za 12 dana sa mapama",
      "Treking Mestia–Ušguli (GPX)",
      "Spisak gostinskih kuća",
      "Fraze na gruzijskom i ruskom",
      "Neobjavljeni snimci",
      "Budžet tabela",
    ],
    agencyPriceCents: 210000,
    diyBudgetCents: 45000,
    priceCents: 5900,
    salePriceCents: null,
    saleEndsAt: null,
    currency: "EUR",
    stats: [
      { icon: "altitude", value: "5.047 m", label: "Kazbek, najviši vrh na ruti" },
      { icon: "distance", value: "860 km", label: "Ukupna kilometraža" },
      { icon: "days", value: "12 dana", label: "Trajanje" },
      { icon: "budget", value: "450 €", label: "Budžet samostalno" },
    ],
    youtubeUrl: null,
    sortOrder: 4,
    trailer: null,
  },
  {
    id: "7b1e9f3a-1c2d-4e5f-8a9b-000000000005",
    slug: "kirgistan-pamir",
    title: "Son-Kul i Pamir",
    region: "Tjen Šan",
    country: "Kirgistan",
    dateLabel: "14 dana · 3.016 m jezero",
    ...img("kirgistan-pamir"),
    summary:
      "Noći u jurti na jezeru Son-Kul, jahanje sa nomadima i Pamirski put. Najdivljija avantura koju smo snimili.",
    descriptionMd: `## Zemlja nebeskih planina

Četrnaest dana od Biškeka preko Isik-Kula i Son-Kula do Oša i Pamirskog puta. Spavanje u jurtama, kumis za doručak i putevi bez signala.

### Šta je u blueprintu
- **Ruta**: 14 etapa sa preporukom za vozača ili samostalni najam 4x4.
- **Jurte**: kako rezervisati preko CBT mreže (Community Based Tourism).
- **Visina**: plan aklimatizacije za Son-Kul i Ala-Kul.
- **Oprema**: šta poneti, a šta iznajmiti u Karakolu.`,
    includes: [
      "Ruta za 14 dana sa mapama",
      "Kontakti vozača i CBT kancelarija",
      "Plan aklimatizacije",
      "Lista opreme",
      "Neobjavljeni snimci",
      "Budžet tabela",
    ],
    agencyPriceCents: 320000,
    diyBudgetCents: 64000,
    priceCents: 7900,
    salePriceCents: null,
    saleEndsAt: null,
    currency: "EUR",
    stats: [
      { icon: "altitude", value: "3.016 m", label: "Jezero Son-Kul" },
      { icon: "temperature", value: "4 °C", label: "Noćna temperatura" },
      { icon: "days", value: "14 dana", label: "Trajanje" },
      { icon: "budget", value: "640 €", label: "Budžet samostalno" },
    ],
    youtubeUrl: null,
    sortOrder: 5,
    trailer: null,
  },
];
