# Raspored stranice materijala (`/moja-putovanja/[slug]`)

Odluka art direktora: **3 kolone, po uzoru na strukturu kursne platforme** (samo struktura; stil ostaje B iz `docs/art-direction.md`).
Kupci su često **stariji ljudi**: na svakom ekranu mora biti savršeno jasno **gde sam, šta da radim i šta je sledeće**. Ništa skriveno, ništa dvosmisleno.

## Struktura sadržaja (umesto tabova Dani / Mapa / Video / Budžet / Pakovanje)
Putovanje je niz **koraka** kroz koje se ide redom:
1. **Pre puta**: priprema, ukupni budžet (tabela), spisak za pakovanje (štikliranje), dokumenta, kako stići.
2. **Dan 1 … Dan N**: jedan korak po danu.
3. **Cela ruta**: mapa cele rute sa svim danima i „Otvori u Google Maps".

Tabovi se uklanjaju. Sve je dostupno kroz ovaj jedan spisak koraka.

## Desktop (≥ 1024px): 3 kolone
```
┌ ← Moja putovanja │ Rosa Khutor              │ ☾ │ Pregledano 3 od 10 ███░░ ┐
├───────────────┬──────────────────────────────┬──────────────────┤
│ KORACI        │ DAN 3 OD 8                    │ ŠTA DANAS RADIŠ  │
│ ✓ Pre puta    │ Soči → Rosa Khutor            │ Polazak  Soči    │
│ ✓ Dan 1       │ ┌──────────────────────────┐  │ Dolazak  Estosad.│
│ ✓ Dan 2       │ │          VIDEO           │  │ Prevoz   voz     │
│ ▶ Dan 3  ←ovde│ │            ▶             │  │ Put      50 min  │
│   Dan 4       │ └──────────────────────────┘  │ Troškovi 34 €    │
│   …           │ Opis dana (kratki pasusi,    │ MESTA DANAS      │
│   Dan 8       │ liste, podebljani saveti)    │ 1 Stanica Adler ↗│
│   Cela ruta   │                               │ 2 Smeštaj      ↗ │
│               │ [← Dan 2]  [✓ Prošao sam ovaj dan]  [Dan 4 →] │ SAVETI           │
└───────────────┴──────────────────────────────┴──────────────────┘
```
- **Leva kolona (≈ 260px), „Koraci"**: lista svih koraka. Svaki red: krug sa brojem ili ✓, naziv („Dan 3 · Soči → Rosa Khutor"). Trenutni korak je istaknut (pozadina `--fill-2` + tekst „Sada gledaš"). Lepljiva pri skrolovanju.
- **Srednja kolona (glavna)**: oznaka „DAN 3 OD 8", veliki naslov, video dana (ako ga nema: fotografija dana ili mapa tog dana, nikad prazno), opis dana, i **na dnu tri velika dugmeta**: „← Dan 2" (sekundarno), „✓ Prošao sam ovaj dan" (primarno, akcenat), „Dan 4 →" (sekundarno). Posle klika na „Prošao sam" automatski prelazi na sledeći dan.
- **Desna kolona (≈ 320px), „Šta danas radiš"**: kratka tabela (polazak, dolazak, prevoz, trajanje, km, troškovi dana), „Mesta danas" sa numerisanim tačkama i dugmetom „Otvori u Google Maps" za svako, mini mapa dana, „Saveti". Lepljiva.
- **Gornja traka**: „← Moja putovanja", ime putovanja, prekidač teme, napredak „Pregledano 3 od 10" sa trakom.

## Telefon (< 768px): sve jedno ispod drugog
1. Gornja traka: „← Nazad", ime putovanja, napredak (traka + „3 od 10").
2. Dugme **„Svi koraci (10)"** koje otvara listu koraka (sheet preko celog ekrana, isti izgled kao leva kolona).
3. „DAN 3 OD 8" + naslov.
4. Video.
5. „Šta danas radiš" (tabela + mesta + Google Maps).
6. Opis dana i saveti.
7. **Lepljiva donja traka**: „← Prethodni" · „✓ Prošao sam" · „Sledeći →", velika dugmad.

Tablet (768–1023): 2 kolone (glavna + desna info), koraci kao na telefonu.

## Pravila za starije korisnike (obavezno)
- Telo teksta **najmanje 17px**, sekundarni tekst najmanje 15px; ništa ispod 15px osim vodenog žiga.
- Dugmad **najmanje 48px** visine, uvek sa **tekstom** (ne samo ikonica), npr. „Sledeći dan →", ne „→".
- Jedno primarno dugme po ekranu: „Prošao sam ovaj dan".
- Uvek vidljivo „gde sam": „Dan 3 od 8" iznad naslova i istaknut red u spisku koraka.
- Bez skrivenih gestova kao jedinog načina: prevlačenje može da postoji, ali dugmad su uvek tu.
- Jasan jezik: „Otvori u Google Maps", „Preuzmi PDF za štampu", „Pogledaj video".
- Napredak se pamti (backend ili localStorage), a pri sledećem ulasku stranica otvara poslednji korak i nudi „Nastavi gde si stao: Dan 3".
- Video: veliko dugme za puštanje, titl/naslov ispod, bez automatskog puštanja.
- Kontrast AA u obe teme, fokus jasno vidljiv.

## URL-ovi
- `/moja-putovanja/[slug]` → otvara poslednji korak ili „Pre puta".
- `/moja-putovanja/[slug]/priprema`, `/moja-putovanja/[slug]/dan/[n]`, `/moja-putovanja/[slug]/ruta`. Svaki korak ima svoj link (dugme „Nazad" u pregledaču radi očekivano).
