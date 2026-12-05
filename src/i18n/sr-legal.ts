// Pravni tekstovi (šabloni). Sve u [UGLASTIM ZAGRADAMA] mora da pregleda pravnik pre objave.
// Deo `sr` objekta (sr.legal), odvojen samo zbog dužine.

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
