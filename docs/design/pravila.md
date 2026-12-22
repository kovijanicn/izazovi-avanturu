# Dizajn pravila: profesionalno, ne „vibe-coded"

> Važi za svaki stil koji art direktor izabere. Konkretne vrednosti (boje, fontovi, skala) dolaze iz izabranog stila u `docs/art-direction.md`.
> Izvori: Apple HIG (typography, materials, motion), Vercel Web Interface Guidelines, analize „AI slop" sajtova 2025–26 (vidi `docs/design/stilovi.pdf`).

## 1. Zabranjeno (znaci AI-generisanog sajta)
Ako neko od ovoga stoji u kodu, to je greška, ne stil:
1. Ljubičasti/indigo/plavi gradijenti, `indigo-500`/`violet-600` dugmad, gradijentni tekst (`bg-clip-text`).
2. Neizmenjeni podrazumevani elementi: shadcn kartice, svuda iste Lucide ikone, isti radius i ista siva senka na svemu.
3. Emoji kao ikonice.
4. Hero sa „pill" značkom iznad naslova i tri identične kartice ispod.
5. Staklo (backdrop-blur) bilo gde. Trake su pune površine uz ivicu ekrana.
6. Sjaj (glow), neonske boje, dekorativne „mrlje" gradijenta u pozadini.
7. Kartica oko svakog bloka. Grupisati razmakom i tankim linijama, ne kutijama.
8. Statusne tačkice, značke i obojeni rubovi bez jasnog značenja.
9. „Skoro dobar" razmak: svaki razmak mora biti iz skale.
10. Više od jednog primarnog dugmeta po ekranu; nelogična hijerarhija dugmadi.
11. Mrtvi linkovi (`href="#"`) i dugmad bez akcije.
12. Lažni citati i izmišljene brojke („10.000+ zadovoljnih putnika"). Brojke i citati moraju biti stvarni ili ih nema.
13. Generičan tekst („Otključaj svoj potencijal", „Doživi magiju"). Tekst je konkretan: dani, kilometri, evri.
14. Animacija radi animacije: sve što se pomera mora nešto da objašnjava.
15. Krem + serif + žalfija zelena kao „ukusan" podrazumevani izbor.

16. Pilule: dugmad, oznake i polja sa punim radijusom. Krug je rezervisan za markaciju i brojeve koraka.
17. Sitni natpisi velikim slovima sa razmaknutim slovima iznad naslova.
18. Ikonica ispred svake stavke spiska kad ne dodaje značenje.
19. Zamućena fotografija kao pozadina ekrana i plutajuće trake koje pokrivaju sadržaj.
20. Isti podatak na više mesta iste strane i prazan plejer umesto snimka.

## 2. Tipografija
- Usko slovo za velike naslove i brojeve, osnovno za sve ostalo. Veličine iz skale; izuzetak su naslovi preko fotografije. Nove veličine se ne izmišljaju.
- Naslovi: `text-wrap: balance`, bez veštačkog zbijanja (usko slovo je već zbijeno).
- Telo teksta 18px, prored ≈ 1.5, najviše ~70 karaktera u redu.
- Cene, datumi, kilometri: `font-variant-numeric: tabular-nums`. Cene preko `Intl.NumberFormat('sr-RS')`.
- Nepreklopivi razmak između broja i jedinice: `7&nbsp;dana`, `49&nbsp;€`, `2.320&nbsp;m`.
- Pravi navodnici „ovako", trotačka `…` („Učitavanje…").
- Ne koristiti Thin/Light debljine za tekst.

## 3. Razmak i raspored
- Mreža od **8px** (4px samo za sitne detalje). Dozvoljene vrednosti: 4, 8, 12, 16, 24, 32, 48, 64, 80, 120, 160.
- Sekcije: 80px na telefonu, 120–160px na desktopu. Sadržaj najviše 980px širine (tekst), slike mogu do ivica.
- Koncentrični radijusi: unutrašnji = spoljašnji − padding. Jedna porodica radijusa.
- Optičko poravnanje: ikone i brojke se poravnavaju po izgledu, ne po kutiji.

## 4. Boja
- **Jedan akcenat**, samo na primarnom dugmetu i aktivnom stanju. Nigde drugde.
- Kontrast teksta ≥ 4.5:1 (AA). Sekundarni tekst se proverava, a ne pogađa.
- Fotografija nosi boju, interfejs je neutralan.

## 5. Pokret
- Animira se samo `transform` i `opacity`. Nikad `transition: all`.
- Opruge: 0.5 s, bounce 0 za UI; bounce 0.15 za „snap" vrteške. Moraju moći da se prekinu u pola pokreta.
- `prefers-reduced-motion`: samo pretapanje, bez pomeranja.
- Česte radnje (tap na dugme) nemaju „šou" animaciju, samo trenutnu povratnu informaciju.

## 6. Stanja (svaki ekran ih ima)
- **Prazno:** dizajnirana poruka i sledeći korak („Još nemaš putovanja. Pogledaj vrtešku →").
- **Učitavanje:** skeleton istog oblika kao sadržaj, ne spinner preko celog ekrana.
- **Greška:** u ravni sa poljem, jasna, sa rešenjem; fokus na prvu grešku.
- **Uspeh:** kratka potvrda (toast), bez konfeta.
- Fokus vidljiv (`:focus-visible`), hover i active pojačavaju kontrast.
- Forme: `type="email"`, `autocomplete`, nalepljivanje se nikad ne blokira, dugme aktivno dok zahtev ne krene.

## 7. Telefon
- `env(safe-area-inset-*)`, `theme-color` jednak pozadini, `touch-action: manipulation`.
- Sheet-ovi: `overscroll-behavior: contain`, zatvaranje povlačenjem.
- Mete za dodir ≥ 48×48px, a važne radnje uvek imaju tekst, ne samo ikonicu.
- Slike imaju zadatu širinu i visinu (bez skakanja rasporeda).

## 8. Fotografija i ikone
- Prave fotografije iz emisija, prirodno gradirane, ljudi mali u velikom pejzažu. Bez stock fotografija.
- Ikone: jedan set, ista debljina linije (1.75px), ručno usklađene. Bez emoji-ja.

## 9. Provera pre predaje (frontend agent)
- [ ] Nijedna stavka iz odeljka 1.
- [ ] Sve veličine fonta, razmaci i radijusi su iz skale (`grep` za proizvoljne vrednosti tipa `text-[13px]`, `p-[22px]`).
- [ ] Akcenat se pojavljuje samo na primarnom dugmetu i aktivnom stanju.
- [ ] Snimci ekrana 390×844 i 1440×900 pregledani; ništa ne izlazi iz okvira.
- [ ] Prazno, učitavanje i greška postoje za svaki ekran koji učitava podatke.
- [ ] `prefers-reduced-motion` proveren.
