// Pravni tekstovi (šabloni). Sve u [UGLASTIM ZAGRADAMA] mora da pregleda pravnik pre objave.
// Deo `sr` objekta (sr.legal), odvojen samo zbog dužine.

import { workdays } from "./sr-merch";
import type { MerchPartnerPublic } from "@/types";

export type LegalSection = { heading: string; paragraphs: string[] };
export type LegalDoc = { title: string; description: string; intro: string; sections: LegalSection[] };

const SELLER = "Izazovi avanturu";
const COMPANY = "[PRAVNA PROVERA: naziv pravnog lica ili preduzetnika, sedište, MB, PIB]";
const EMAIL = "kontakt@izazoviavanturu.rs";
// [ODLUKA ART DIREKTORA] 14 ili 30 dana. Ista vrednost stoji u sr.checkout.guarantee i sr.trip.faq.
const REFUND_DAYS = "14";

export const legal = {
  draftNote: "Nacrt. Tekst čeka pravnu proveru; mesta označena sa [PRAVNA PROVERA] nisu konačna.",
  updated: "Poslednja izmena: [PRAVNA PROVERA: datum objave]",
  contactEmail: EMAIL,
  footer: {
    label: "Pravne informacije",
    terms: "Uslovi korišćenja",
    privacy: "Privatnost",
    refund: "Povraćaj novca",
    merchTerms: "Uslovi za merch",
    contact: "Kontakt",
    copyright: (year: number) => `© ${year} ${SELLER}`,
  },
  terms: {
    title: "Uslovi korišćenja",
    description: "Uslovi kupovine i korišćenja digitalnih blueprintova putovanja.",
    intro: `Ovi uslovi važe za sajt i digitalne proizvode „${SELLER}“. Kupovinom blueprinta prihvataš ove uslove.`,
    sections: [
      {
        heading: "Ko prodaje",
        paragraphs: [
          `Sadržaj pravi i održava ${SELLER} (${COMPANY}).`,
          "Plaćanje obrađuje Lemon Squeezy (Lemon Squeezy, LLC) kao prodavac u evidenciji (merchant of record): on naplaćuje, izdaje račun i obračunava PDV za tvoju zemlju. Na izvodu se pojavljuje Lemon Squeezy.",
        ],
      },
      {
        heading: "Šta kupuješ",
        paragraphs: [
          "Blueprint je digitalni vodič za samostalno putovanje: ruta dan po dan, mape, video snimci, budžet i spisak za pakovanje. Ne kupuješ turistički aranžman, prevoz ni smeštaj, i nismo turistička agencija.",
          "Cene, rute i radna vremena su proverene u vreme snimanja. Menjaju se, pa pre puta proveri ono od čega zavisi tvoj plan.",
        ],
      },
      {
        heading: "Pristup",
        paragraphs: [
          "Posle uplate na email koji si upisao stiže link za pristup, bez lozinke. Pristup je lični i traje dok sajt radi. [PRAVNA PROVERA: rok trajanja pristupa]",
          "Blueprint je licenca za jednu osobu ili jedno društvo koje zajedno ide na isti put. Deljenje naloga, materijala, PDF-a ili snimaka sa drugima, preprodaja i javno objavljivanje su zabranjeni.",
          "Nalog može biti prijavljen na najviše 3 uređaja. Materijali nose vodeni žig sa tvojim emailom i nevidljivi otisak kupca. Kad sistem primeti neuobičajeno mnogo zahteva ili korišćenje sa mnogo mesta odjednom, pristup se privremeno zaključava, a otključavaš ga linkom na mejl.",
        ],
      },
      {
        heading: "Cena i plaćanje",
        paragraphs: [
          "Cena je jednokratna, u evrima, sa uračunatim porezom gde ga Lemon Squeezy obračunava. Nema pretplate ni skrivenih troškova.",
          "Kodovi za popust važe dok traju i ne mogu se naknadno primeniti na već plaćenu kupovinu.",
        ],
      },
      {
        heading: "Povraćaj novca",
        paragraphs: [`Ako ti blueprint ne pomogne, vraćamo novac u roku od ${REFUND_DAYS} dana od kupovine. Detalji su na stranici „Povraćaj novca“.`],
      },
      {
        heading: "Odgovornost",
        paragraphs: [
          "Putuješ samostalno i na sopstvenu odgovornost. Blueprint je savet iz našeg iskustva, ne garancija uslova na terenu (vreme, staze, granice, cene).",
          "[PRAVNA PROVERA: ograničenje odgovornosti u skladu sa Zakonom o zaštiti potrošača i Zakonom o obligacionim odnosima]",
        ],
      },
      {
        heading: "Izmene i sporovi",
        paragraphs: [
          "Uslove možemo da menjamo; za već kupljene blueprintove važe uslovi iz trenutka kupovine.",
          "[PRAVNA PROVERA: merodavno pravo i nadležni sud; vansudsko rešavanje potrošačkih sporova]",
        ],
      },
      {
        heading: "Kontakt",
        paragraphs: [`Pitanja i reklamacije: ${EMAIL}. Odgovaramo u roku od 8 dana. [PRAVNA PROVERA: rok za odgovor na reklamaciju]`],
      },
    ],
  } satisfies LegalDoc,
  privacy: {
    title: "Politika privatnosti",
    description: "Koje podatke prikupljamo, zašto i koliko dugo ih čuvamo.",
    intro: "Prikupljamo samo ono što je potrebno da ti prodamo blueprint i otvorimo pristup. Ne prodajemo podatke i nemamo kolačiće za praćenje.",
    sections: [
      {
        heading: "Rukovalac podacima",
        paragraphs: [`${SELLER} (${COMPANY}). Kontakt za privatnost: ${EMAIL}.`],
      },
      {
        heading: "Koje podatke čuvamo",
        paragraphs: [
          "Email adresu: za nalog bez lozinke i za slanje linka za pristup.",
          "Podatke o kupovini: koje putovanje, kada i po kojoj ceni, da bismo ti otvorili pristup i rešili reklamaciju.",
          "Podatke kartice nikad ne vidimo ni ne čuvamo; njih obrađuje Lemon Squeezy.",
        ],
      },
      {
        heading: "Kome ih dajemo",
        paragraphs: [
          "Lemon Squeezy (plaćanje i račun), Supabase (baza i prijava), Resend (slanje mejlova), Vercel (hosting i analitika bez kolačića). Svi obrađuju podatke samo za nas. [PRAVNA PROVERA: prenos podataka van Srbije i osnov prenosa]",
        ],
      },
      {
        heading: "Merch porudžbine",
        paragraphs: [
          "Merch prodaje partnerska firma (podaci su na stranici proizvoda i u uslovima za merch). Kad poručiš merch, ime, telefon, adresu, email (ako ga upišeš) i stavke porudžbine prosleđujemo toj firmi da bi izradila, poslala i naplatila paket. Za merch nije potreban nalog.",
          "Partner je samostalni rukovalac za podatke koje koristi za isporuku, račun i reklamacije; mi čuvamo porudžbinu da bi mogao da pratiš status preko linka. Podatke kartice za merch ne vidimo: plaćanje ide direktno partneru. [PRAVNA PROVERA: odnos rukovalac/obrađivač između nas i partnera, ugovor o obradi]",
          "Merch porudžbine čuvamo [PRAVNA PROVERA: rok čuvanja, npr. 2 godine od isporuke zbog reklamacija], pa ih brišemo ili anonimizujemo.",
        ],
      },
      {
        heading: "Kolačići i analitika",
        paragraphs: [
          "Koristimo samo neophodne kolačiće: za prijavu i za izbor teme (svetla ili tamna, u pregledaču). Analitika (Vercel Web Analytics) broji posete bez kolačića i bez praćenja između sajtova, pa nema ni banera za kolačiće.",
        ],
      },
      {
        heading: "Koliko dugo",
        paragraphs: [
          "Nalog i kupovine čuvamo dok imaš pristup ili dok ne zatražiš brisanje. Podatke o računima čuvamo onoliko koliko propisi traže. [PRAVNA PROVERA: rokovi čuvanja]",
        ],
      },
      {
        heading: "Tvoja prava",
        paragraphs: [
          `Možeš da tražiš uvid, ispravku, brisanje ili prenos svojih podataka: piši na ${EMAIL}. Imaš pravo na pritužbu Povereniku za informacije od javnog značaja i zaštitu podataka o ličnosti.`,
          "[PRAVNA PROVERA: usklađenost sa Zakonom o zaštiti podataka o ličnosti (ZZPL) i GDPR za kupce iz EU]",
        ],
      },
    ],
  } satisfies LegalDoc,
  refund: {
    title: "Povraćaj novca",
    description: `Garancija povraćaja novca u roku od ${REFUND_DAYS} dana.`,
    intro: `Ako ti blueprint ne pomogne, vraćamo novac. Bez formulara i bez objašnjavanja, dok nisi preuzeo PDF i otvorio više od 2 dana materijala.`,
    sections: [
      {
        heading: "Rok",
        paragraphs: [
          `${REFUND_DAYS} dana od kupovine. [ODLUKA ART DIREKTORA: 14 ili 30 dana]`,
          "[PRAVNA PROVERA: odnos garancije prema zakonskom pravu na odustanak kod digitalnog sadržaja, čl. 27–28 Zakona o zaštiti potrošača]",
        ],
      },
      {
        heading: "Kada važi",
        paragraphs: [
          "Povraćaj važi dok nisi preuzeo PDF i dok nisi otvorio više od 2 dana materijala. Sistem to beleži automatski. Tako garancija ostaje za one kojima blueprint ne odgovara, a ne za preuzimanje celog sadržaja pa povraćaj.",
          "[PRAVNA PROVERA: saglasnost kupca na početak isporuke digitalnog sadržaja pre isteka roka za odustanak, čl. 37 Zakona o zaštiti potrošača]",
        ],
      },
      {
        heading: "Kako",
        paragraphs: [
          `Odgovori na mejl o kupovini ili piši na ${EMAIL} sa adrese sa koje si kupio. Navedi putovanje; razlog nije obavezan.`,
          "Novac vraća Lemon Squeezy na istu karticu, obično za 5 do 10 radnih dana, zavisno od banke.",
        ],
      },
      {
        heading: "Posle povraćaja",
        paragraphs: ["Pristup materijalima tog putovanja se zatvara. Ostala kupljena putovanja ostaju."],
      },
    ],
  } satisfies LegalDoc,
};

/** Uslovi za merch: prodavac je partnerska firma; tekst se sastavlja iz njenih podešavanja. */
export function merchTermsDoc(p: MerchPartnerPublic): LegalDoc {
  const c = p.company;
  const rsd = (cents: number) => `${new Intl.NumberFormat("sr-RS").format(Math.round(cents / 100))} RSD`;
  const d = p.delivery;
  const pay: Record<string, string> = {
    cod: "pouzećem (gotovinom ili karticom kuriru, pri preuzimanju)",
    partner_link: "karticom, preko linka za plaćanje koji ti pošalje prodavac",
    bank_ips: "uplatom na račun prodavca ili IPS-om",
  };
  return {
    title: "Uslovi kupovine merch-a",
    description: `Ko prodaje merch, kako se plaća, isporuka, odustanak i reklamacije. Prodavac: ${c.name}.`,
    intro: `Merch (majice, duksevi, kačketi, posteri) prodaje ${c.name}. ${SELLER} samo prikazuje proizvode i prosleđuje porudžbinu prodavcu. Ugovor o kupovini zaključuješ sa prodavcem.`,
    sections: [
      {
        heading: "Prodavac",
        paragraphs: [
          `${c.name}, ${c.address}. PIB ${c.pib}, MB ${c.mb}. Email ${c.email}, telefon ${c.phone}.`,
          `Prodavac izrađuje, pakuje i šalje proizvode, izdaje fiskalni račun i naplaćuje. ${SELLER} (${COMPANY}) ne naplaćuje merch i ne prima novac za njega. [PRAVNA PROVERA: ugovor između ${SELLER} i prodavca, status posrednika]`,
        ],
      },
      {
        heading: "Porudžbina",
        paragraphs: [
          "Poručuješ bez naloga: ime, telefon i adresa za isporuku su obavezni, email je opcion. Cene su u dinarima sa PDV-om, cena isporuke se vidi pre porudžbine. [PRAVNA PROVERA: da li je prodavac u sistemu PDV-a]",
          "Ugovor je zaključen kad prodavac potvrdi porudžbinu (status „Potvrđena“ ili poruka prodavca). Ako proizvoda nema, prodavac te obaveštava i porudžbina se otkazuje bez troškova. [PRAVNA PROVERA: trenutak zaključenja ugovora na daljinu]",
          "Merch se poručuje odvojeno od blueprintova putovanja; nema zajedničke korpe ni zajedničkog plaćanja.",
        ],
      },
      {
        heading: "Plaćanje",
        paragraphs: [
          `Načini plaćanja: ${p.paymentMethods.map((m) => pay[m]).join("; ")}. Novac ide direktno prodavcu.`,
          "Kod proizvoda koji se izrađuju po porudžbini prodavac može tražiti plaćanje unapred.",
        ],
      },
      {
        heading: "Isporuka",
        paragraphs: [
          `Isporuka u Srbiji, kurirom ${d.courier}, za ${workdays(d.daysMin, d.daysMax)} od potvrde. Cena isporuke ${rsd(d.priceCents)}${d.freeOverCents !== null ? `, besplatna za porudžbine od ${rsd(d.freeOverCents)}` : ""}.`,
          `Proizvodi koji se izrađuju po porudžbini traže još ${p.production.daysMin}–${p.production.daysMax} dana. Status i broj pošiljke vidiš na stranici porudžbine (link u mejlu ili posle porudžbine).`,
        ],
      },
      {
        heading: "Odustanak od ugovora",
        paragraphs: [
          "Imaš pravo da odustaneš od kupovine u roku od 14 dana od prijema paketa, bez navođenja razloga. Izjavu o odustanku šalješ prodavcu na email; prodavac vraća novac najkasnije 14 dana od prijema izjave. Trošak vraćanja robe snosi kupac.",
          "Pravo na odustanak nemaš za proizvode izrađene po tvojoj posebnoj specifikaciji. [PRAVNA PROVERA: da li izrada po porudžbini iz standardnog asortimana spada u izuzetak, čl. 36 Zakona o zaštiti potrošača]",
          "[PRAVNA PROVERA: obrazac za odustanak (prilog Zakona o zaštiti potrošača) i obaveštenja pre zaključenja ugovora na daljinu, čl. 27]",
        ],
      },
      {
        heading: "Reklamacije",
        paragraphs: [
          `Ako proizvod ima nedostatak, reklamaciju šalješ prodavcu na ${c.email}, sa brojem porudžbine i fotografijom. Prodavac odgovara u roku od 8 dana i rešava je najkasnije u roku od 15 dana. [PRAVNA PROVERA: rokovi za reklamaciju, čl. 56 Zakona o zaštiti potrošača]`,
        ],
      },
      {
        heading: "Uslovi prodavca",
        paragraphs: p.termsText.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean),
      },
      {
        heading: "Sporovi",
        paragraphs: [
          "[PRAVNA PROVERA: vansudsko rešavanje potrošačkih sporova (lista tela pri ministarstvu), nadležni sud, merodavno pravo]",
          `Za pitanja o sajtu i pristupu porudžbini piši nama na ${EMAIL}; za proizvod, isporuku, plaćanje i povraćaj novca prodavcu.`,
        ],
      },
    ],
  };
}
