# Art direkcija

> Vlasnik ovog dokumenta je art direktor. Agenti ga čitaju pre svakog vizuelnog rada; promene predlažu, ne uvode sami.
> Obavezna pravila protiv „vibe-coded" izgleda: `docs/design/pravila.md`. Izabrani stil: **B „Tamni prostorni"** iz `docs/design/stilovi.pdf` (strane 8–12; izvori maketa u `docs/design/stilovi-src/b.js`), uz svetlu temu.

## Osećaj
Kao visionOS: tamna soba, fotografije lebde u dubini. Dubinu prave rotacija, skala i opacitet, ne dekoracija.
Staklo samo na kontrolama koje plutaju; sve ostalo je puna površina. Bez sjaja, senki u boji i gradijenta u tekstu.
Fotografija nosi boju, interfejs je neutralan. Jedan topli akcenat (amber), samo na primarnom dugmetu i aktivnom stanju.

## Teme
Dve teme, **svetla i tamna**. Tamna je stil B iz PDF-a; svetla je ista arhitektura na svetloj „sobi".
- Podrazumevano se **prati podešavanje uređaja** (`prefers-color-scheme`) i menja se uživo kad se ono promeni.
- Prekidač **sunce/mesec** (`ThemeToggle`, ručno crtana SVG ikonica, linija 1,5 px) stoji u gornjoj traci levo od dugmeta naloga. Klik menja svetla↔tamna i **pamti izbor** (`localStorage.theme`); posle toga se podešavanje uređaja više ne prati.
- Bez treptanja: inline skript u `<head>` postavlja `data-theme` na `<html>` pre prvog iscrtavanja. Stranice ostaju statičke (tema ne ide preko servera).
- `theme-color`: tamna `#000000`, svetla `#F5F5F7` (oba `<meta>` sa `media`, a posle učitavanja i klika usklađuju se sa izabranom temom).
- Pri kliku se boje pretapaju 200 ms (samo `background-color`/`color`); uz `prefers-reduced-motion` bez pretapanja.

## Tokeni
Jedan izvor istine: CSS promenljive u `src/app/globals.css` na `:root[data-theme="dark"|"light"]`; Tailwind boje (`bg-bg`, `bg-elevated`, `text-ink`, `text-ink-2`, `bg-accent`…) pokazuju na njih. Hardkodovane boje u komponentama nisu dozvoljene.

| Token | Tamna | Svetla | Upotreba |
|---|---|---|---|
| `--bg` | `#000000` | `#F5F5F7` | pozadina strane |
| `--elevated` | `#1C1C1E` | `#FFFFFF` | sadržajni paneli, sheet |
| `--fill` / `--fill-2` | `#2C2C2E` / `#3A3A3C` | `#E8E8ED` / `#DCDCE1` | sekundarno dugme, polje, skeleton / hover |
| `--ink` | `#F5F5F7` | `#1D1D1F` | tekst |
| `--ink-2` | `#A1A1A6` (8,2:1 na bg, 6,6:1 na panelu) | `#6E6E73` (4,7:1 na bg, 5,1:1 na panelu) | sekundarni tekst |
| `--hairline` | `rgba(255,255,255,.12)` | `rgba(0,0,0,.08)` | tanke linije, ivica panela i stakla |
| `--glass` | `rgba(30,30,32,.55)`, blur 30, saturate 160% | `rgba(255,255,255,.62)`, blur 30, saturate 180% | plutajuće kontrole |
| `--glass-solid` | `rgba(28,28,30,.94)` + blur 30 | `rgba(255,255,255,.94)` + blur 30 | traka sa cenom na stranici putovanja (sadržaj se ne čita kroz nju) |
| `--accent` | `#F2B35B`, crn tekst (11,4:1) | isto | primarno dugme (isto u obe teme) |
| `--accent-ink` | `#F2B35B` | `#9A5B00` (5,0:1 na bg, 5,4:1 na panelu) | akcenat kao tekst / aktivno stanje |
| `--danger` | `#FF6961` | `#D70015` | greške u formi |
| tekst na fotografiji | `#F5F5F7`, 72% za podnaslov | isto | kartice vrteške |
| tamni sloj ispod teksta na fotografiji | gradijent do `rgba(0,0,0,.7)` | isto | kartice vrteške |

Kontrast `--ink-2` i `--accent-ink` na `--bg`/`--elevated` je ≥ 4,5:1 u obe teme (provereno skriptom).

## Tipografija
**Onest** (`next/font/google`, varijabilni, latin + latin-ext). Debljine: 400 za tekst, 600 za naslove, cene i dugmad.
Skala (telefon / desktop), Tailwind klase `text-t1…t6` i `md:text-d1…d3`:

| Nivo | Veličina | Prored | Tracking | Upotreba |
|---|---|---|---|---|
| t1 / d1 | 44 / 76 | 1,05 / 1,02 | −0,02 / −0,025em | zemlja na početnoj, naslov putovanja |
| t2 / d2 | 30 / 44 | 1,13 / 1,05 | −0,015 / −0,02em | naslov aktivne kartice, „Moja putovanja" |
| t3 / d3 | 22 / 28 | 1,25 / 1,2 | −0,01em | naslovi panela, cena u traci, datumi na desktop početnoj |
| t4 | 17 | 1,47 | −0,022em | telo teksta, dugmad |
| t5 | 15 | 1,4 | −0,01em | sekundarni tekst, pill-ovi |
| t6 | 12 | 1,33 | 0 | brojač, sitne napomene |

Brojke `tabular-nums`; naslovi `text-wrap: balance`.

## Radijusi i razmak
- Radijusi: **28** paneli i kartice, **16** unutrašnji elementi (slike u panelima, polja), **pun** za kontrole (dugmad, pill-ovi, trake). Koncentrično: panel 28 sa paddingom 12 → slika 16.
- Razmak iz mreže 8 px (4, 8, 12, 16, 24, 32, 48…). Margina strane 16 px na telefonu.

## Staklo i površine
- Staklo (`glass`) **samo** na plutajućim kontrolama: gornja traka (desktop: staklena traka 720 px, odvojena od ivica; telefon: okrugle staklene ikonice 44 px), stat pill-ovi ispod vrteške, traka sa cenom na početnoj, okrugla dugmad preko hero fotografije, toast.
- Traka sa cenom na stranici putovanja: `glass-solid` (jak veo), da se sadržaj ispod ne čita.
- Sadržaj (paneli na stranici putovanja, nalog, prijava) je `panel`: `--elevated` + hairline, bez stakla i bez senke.
- Checkout sheet je puna `--elevated` površina iznad prigušene strane (`rgba(0,0,0,.55)`).

## Dugmad
- Primarno: `--accent`, crn tekst, pun radijus, visina 48 (u sheet-u 56 preko cele širine). Najviše jedno po ekranu.
- Sekundarno: `--fill`, tekst `--ink`.
- Nema sjaja ni obojenih senki.

## Početna strana (`/`): anatomija
```
  ▁▁▁▁ ▁▁▁▁ ▁▁▁▁ ▁▁▁▁            (telefon: trake napretka)
  Izazovi avanturu  (tema)(nalog)  (gornja traka)
                 Rusija           t1 / d1
           8 dana · 3 ski centra  t5 / d3, --ink-2

  [kartica] [kartica] [ CENTRALNA KARTICA ] [kartica] [kartica]
     -2        -1            0               +1        +2

  ( 2.320 m ) ( −12 °C ) ( 77 km )      29 € 49 €  [Pogledaj putovanje]
```
- **Centralna kartica**: fotografija preko cele kartice; donji gradijent do 70% crne (od 45% visine); naziv t2 (30 px), semibold, `#F5F5F7`; region t5, 72%. Fotografija i tekst na njoj su isti u obe teme.
- **Isečak u gornjem desnom uglu** („notch"), samo na aktivnoj kartici: 72×40 px, konkavni prelazi 14 px (CSS mask). U njemu brojač `1 / 20` (t6, `tabular-nums`, `--ink` 80%; stoji na sceni pa prati temu).
- **Bočne kartice**: ±1 skala 0,82, `rotateY` ±18°, zatamnjenje 10%; ±2 skala 0,68, ±28°, 25%. Zatamnjenje je sloj boje scene (`--bg`): u tamnoj temi kartice tonu u crno, u svetloj blede ka svetlom. Naslov t3 / d3, bez regiona. Bez isečka.
- **Stat pill-ovi**: staklo, visina 36, ikona 18 px, t5. Crossfade sa aktivnom karticom.
- **Cena i dugme „Pogledaj putovanje"**: telefon: plutajuća staklena traka 72 px na dnu (cena t3, stara cena t6 precrtana, „Blueprint · akcija" t6); desktop: u istom redu sa pill-ovima (širina 900 px).
- **Scena**: fotografija aktivnog putovanja, `blur(40px)`, `scale(1.2)`, crossfade 600 ms.
  - Tamna: `brightness(.45)` + vinjeta ka `rgba(0,0,0,.75)`.
  - Svetla: beli veo `--bg` 70% preko fotografije + blaga vinjeta ka `--bg`.

## Interakcija (kao Instagram stories)
- **Kružna vrteška**: nema kraja. Levo od prve kartice stoje poslednje (npr. `19 / 20` i `20 / 20` levo od `1 / 20`). Brojač i trake napretka uvek pokazuju pravi indeks.
- Prevlačenje levo/desno (drag sa inercijom, snap na karticu). Prag: 20% širine ili brzina > 500 px/s. Bez gumenog otpora (krug nema krajeve).
- Tap na bočnu karticu je čini aktivnom (najkraćim putem kroz krug). Tap na aktivnu karticu otvara `/trip/[slug]` (fade + scale).
- Tastatura ←/→ i Enter; točkić miša / trackpad horizontalno (debounce, jedan korak po gestu).
- Na mobilnom, iznad gornje trake tanke trake napretka (po jedna za svako putovanje, popunjene do aktivne). Auto-napredovanje se NE uključuje.
- Opruga: `type: "spring", stiffness: 260, damping: 30`.
- Kod malog broja putovanja kartica koja prelazi sa jedne strane kruga na drugu je u tom trenutku nevidljiva (nema skoka).

## Raspored po ekranima
- **Telefon (< 768 px)**: centralna kartica do 76vw (ograničena i visinom ekrana), odnos 3:4,2; ±1 kartice uz ivice ekrana, vidi se samo njihov deo; ±2 sakrivene. Pill-ovi u jednom redu, horizontalni scroll ako ne staju.
- **Tablet**: vidljive ±1, gornja traka staklena.
- **Desktop (≥ 1024 px)**: pet kartica kao na referenci; centralna do 340 px široka, ograničena visinom ekrana.

## Stranica putovanja (`/trip/[slug]`)
- Hero: ista fotografija (nastavak iz kartice), prelazi u boju pozadine (`--bg`). Region · zemlja (t5, `--ink-2`), naslov t1 / d1, trajanje t5. Tekst je u boji teme, na delu gde je fotografija već prešla u pozadinu.
- Gore preko fotografije: okrugla staklena dugmad (nazad; tema i nalog desno) i blago zatamnjenje 35% iza njih.
- Ispod: stat pill-ovi na `--elevated` (nisu staklo, jer su sadržaj), kratak opis t4.
- Paneli (`panel`, radius 28): „Agencija ili sam?" (dve trake: agencija puna, „sam" srazmerno; „Uštediš 1.851 €." t4 semibold), „Šta dobijaš" (redovi sa tankim linijama), „O putovanju", epizoda, galerija, česta pitanja.
- **Traka sa cenom**: telefon/tablet plutajuća traka 72 px, `glass-solid`, cena + „Kupi blueprint". Desktop: lepljivi panel desno.

## Checkout
- Bottom-sheet (telefon) / centrirani modal (desktop), `--elevated`, radius 28, ručica za povlačenje.
- Zaglavlje „Kupi blueprint" (t3) + okruglo dugme za zatvaranje. Red putovanja: slika 72 px (radius 16), naziv, „region · digitalni pristup", cena desno.
- Korak 1: prijava (email + Google). Ako je već prijavljen, preskače se.
- Korak 2: „Ukupno, jednom" + cena, dugme „Nastavi na plaćanje · 29 €" (56 px, puna širina), napomena sa katancem (t6).
- **Demo režim** (`/api/me` → `demo: true`): umesto napomene o plaćanju piše tiho, t6, „Demo: plaćanje je simulirano…". Na `/account` uz email stoji „· Demo". Nema značke iznad naslova.

## Nalog (`/account`)
- „Moja putovanja" t2 / d2, email t5 `--ink-2`.
- Kupljena putovanja: paneli (radius 28, padding 12), slika 96 px (radius 16), naziv t4, datum t6, „Materijali u pripremi" t6.
- Odjava kao red u panelu. Uspeh: toast (jak veo) sa ikonicom čekiranja u prstenu, bez konfeta.
- Stanja: skeleton istog oblika, prazno sa dugmetom „Pogledaj putovanja", greška sa „Pokušaj ponovo".

## Ton teksta
Direktan, avanturistički, „ti" obraćanje. Kratko i konkretno: dani, kilometri, evri. Primeri: „Kreni našim stopama.", „Isto putovanje. Do 10× manje para.", „Kupi blueprint".
