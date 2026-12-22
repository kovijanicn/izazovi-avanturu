# Art direkcija

> Vlasnik ovog dokumenta je art direktor. Agenti ga čitaju pre svakog vizuelnog rada; promene predlažu, ne uvode sami.
> Obavezna pravila protiv „vibe-coded" izgleda: `docs/design/pravila.md`.
> Pravac: **„Markacija"** (decembar 2026). Menja raniji stil B („Tamni prostorni"), čije su makete u `docs/design/stilovi.pdf`.

## Ideja
Sajt izgleda kao stvar sa puta, ne kao aplikacija. Izvor je planinarska **markacija**: bela tačka u crvenom krugu, znak koji na Balkanu svi znaju i koji znači „ovuda je neko već prošao". To je tačno ono što prodajemo.
- Markacija je znak sajta, tačka na ruti i oznaka pređenog koraka. Ne koristi se kao ukras.
- Druga stvar po kojoj se sajt pamti je **putna knjiga**: stvarni kilometri i mesta duž crvene linije.
- Fotografije iz emisije nose boju i emociju. Interfejs je miran, ravan i čitljiv.

## Boje
Tokeni u `src/app/globals.css` na `:root[data-theme]`. Boje se ne upisuju u komponente.

| Token | Svetla (krečnjak) | Tamna (borova šuma) | Upotreba |
|---|---|---|---|
| `--bg` | `#EDEEEA` | `#101613` | strana |
| `--elevated` | `#F8F8F5` | `#18201C` | trake uz ivicu, prozori |
| `--fill` / `--fill-2` | `#DFE1DA` / `#D1D5CC` | `#232D28` / `#2F3B35` | sekundarno dugme, polje |
| `--ink` | `#17201B` | `#EEF0EA` | tekst |
| `--ink-2` | `#525D57` | `#A7B2AB` | sekundarni tekst (≥ 4,5:1 na svim podlogama) |
| `--accent` | `#C4321C` | `#CB3820` | glavno dugme, aktivna stavka, markacija; beli tekst ≥ 4,5:1 |
| `--danger` | `#A3171F` | `#FF8A80` | greške, uvek uz tekst |

Tema prati uređaj; sunce/mesec u gornjoj traci menja i pamti izbor (`localStorage.theme`). Inline skript sprečava treptanje.

## Slovo
**Sofia Sans** (Lettersoup, Sofija), jedna porodica u dve širine, preko `next/font`:
- **Extra Condensed 800**: naslovi, brojevi i mesta na ruti. Kao tabla pored puta. Klase `text-t1`, `text-t2` ili `font-display`.
- **Osnovna širina**: sve ostalo, 400 za tekst, 600–700 za dugmad i nazive.

Skala telefon / desktop: t1 56/104 · t2 38/60 · t3 23/28 · t4 18 · t5 16 · t6 14. Ništa manje od 14 (izuzetak: broj u korpi). Naslov putovanja je veći od skale: 80 / 152.

## Oblik
- Radijusi 4–6 px. Krug samo za markaciju, brojeve koraka i uzorke boje.
- Nema stakla, zamućenja, plutajućih traka ni kutije oko svakog bloka. Celine deli tanka linija i vazduh.
- Senka samo na karticama vrteške.

## Navigacija
- **Telefon:** gore znak i tema, dole traka sa tri stavke i nazivima: Rute, Merch, Moja putovanja.
- **Od tableta:** iste stavke u gornjoj traci.
- Na stranici putovanja i proizvoda donju traku menja traka za kupovinu, a povratak piše rečima („‹ Sva putovanja").

## Početna
Prvo rečenica o tome šta je ovo i šta je „blueprint", pa putovanja.
- **Telefon:** prvo putovanje krupno (fotografija, naziv, trajanje, cena, dugme), ostala u spisku. Samo skrol, ništa se ne otkriva prevlačenjem.
- **Od tableta:** kružna coverflow vrteška (±1: 0,82 i 18°; ±2: 0,68 i 28°), isečak 72×40 sa brojačem na aktivnoj kartici, strelice, tastatura i prevlačenje. Ispod: šta je izabrano, cena, dugme. Točkić skroluje stranu.

## Stranica putovanja
1. Fotografija (ili tiha petlja najave) sa dugmetom „Pogledaj najavu". Telefon: naslov ispod slike. Desktop: naslov na slici.
2. Rezime i činjenice kao tehnički list.
3. **Ruta i video**: putna knjiga. Puna crvena linija je snimljeno, isprekidana stiže. Podaci: `src/content/trip-extras.ts`, samo provereni kilometri.
4. Poglavlja pre polaska i PDF-ovi.
5. „Sa puta": fotografije jedna ispod druge, sa potpisom šta je na njima.
6. Šta dobijaš, o putovanju, česta pitanja.

Kupovina: telefon traka uz donju ivicu; desktop lepljiva kolona desno. Prazan plejer se ne prikazuje.

## Kupovina, nalog, materijali
- Kupovina: list odozdo (telefon) ili prozor (desktop), jedno polje i jedno crveno dugme.
- Moja putovanja: spisak sa slikom i dugmetom „Otvori".
- Materijali: tri kolone na desktopu; na telefonu „Svi koraci" i donja traka. Pređen korak dobija markaciju, trenutni pun krug, traka napretka je crvena.

## Ton teksta
Direktno, „ti", bez parola. Dani, kilometri, evri. „Kreni putem kojim smo već prošli." Ništa izmišljeno: ni brojke, ni citati, ni imena.
