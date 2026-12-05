# Zaštita od umnožavanja (deljenja i kopiranja blueprintova)

## Iskreno na početku
Ništa što se prikazuje na ekranu ne može se 100% zaštititi: ko hoće, uslikaće ekran ili snimiti video. Cilj nije neprobojan zid, nego da:
1. **deljenje bude nezgodno** (ne može se samo proslediti link ili lozinka),
2. **svaka kopija bude obeležena** kupcem (zna se ko je pustio),
3. **kopija brzo zastari** (pravi kupci dobijaju ažuriranja),
4. **pravi kupci ne budu kažnjeni** (bez blokiranja desnog klika i sličnih trikova koji smetaju, a ne štite).

## Gde je vrednost i šta se najlakše krade
| Šta | Rizik danas | Zaštita |
|---|---|---|
| Video lekcije | **Najveći.** Ako su na YouTube-u kao „unlisted", svako sa linkom ih gleda. | Privatni video servis sa potpisanim linkovima i vodenim žigom |
| PDF za offline | Prosleđuje se mejlom ili u grupama | PDF se pravi posebno za svakog kupca, sa njegovim emailom na svakoj strani |
| Nalog | Kupac podeli login sa drugarima | Nema lozinke (samo link na mejl), ograničen broj uređaja |
| Tekst, dani, mapa | Kopiranje teksta, skrinšotovi | Vodeni žig sa emailom u interfejsu, nevidljivi otisak u tekstu |
| Slike | Direktni linkovi ka fajlovima | Privatno skladište, linkovi koji ističu |
| Ceo sadržaj | Botovi koji „pokupe" sve | Ograničenje broja zahteva, zabrana indeksiranja |

## Predlog po fazama

### Faza 1: sada, jeftino (1 krug rada, bez novih servisa)
1. **Bez lozinke za kupce** (već je tako: prijava samo linkom na email). Da bi neko podelio nalog, mora da da pristup svom mejlu, što ljudi ne rade.
2. **Najviše 3 uređaja po nalogu.** Četvrti uređaj traži potvrdu na mejl i odjavljuje najstariji. Pregled uređaja na `/account` („Odjavi sve").
3. **Vodeni žig u interfejsu:** diskretno, na dnu svake kartice dana i preko videa piše email kupca („Pripremljeno za ana@…"). Skrinšot uvek nosi ime.
4. **Materijali samo preko zaštićenog API-ja** (već je tako), plus ograničenje: npr. najviše 300 zahteva za materijale na sat po korisniku. Kopiranje celog sadržaja botom postaje sporo i vidljivo.
5. **Privatne slike i fajlovi:** Supabase skladište je privatno, a slike materijala idu preko potpisanih linkova koji ističu za 1 sat.
6. **Zabrana indeksiranja** (`noindex`) za sve stranice materijala, da Google nikad ne prikaže plaćeni sadržaj.
7. **Uslovi korišćenja:** jasna rečenica da je blueprint licenca za jednu osobu (ili jedno društvo na istom putu) i da je deljenje zabranjeno. Već postoji šablon u `/uslovi`, treba dopuniti.

### Faza 2: pre lansiranja (mali mesečni trošak)
8. **Video na privatnom servisu umesto YouTube-a:** Bunny Stream (oko 1–5 €/mes za ovaj obim) ili Vimeo (Starter). Video se pušta samo na našem domenu, preko linka koji ističe, sa emailom kupca kao plutajućim vodenim žigom. YouTube ostaje samo za besplatne epizode.
9. **PDF po kupcu:** PDF se generiše na serveru u trenutku preuzimanja, sa emailom i brojem porudžbine u podnožju svake strane i u metapodacima. Link za preuzimanje ističe za 10 minuta, najviše 5 preuzimanja.
10. **Zaštita od zloupotrebe garancije** (kupi, preuzme sve, traži povraćaj): povraćaj važi dok nije preuzet PDF i dok nije otvoreno više od 2 dana materijala. Sistem to beleži automatski.

### Faza 3: kasnije, ako se pojave kopije
11. **Nevidljivi otisak u tekstu:** svaki kupac dobija neznatno drugačiju verziju teksta (nevidljivi znakovi, sitne razlike u formulaciji). Ako se kopija pojavi na internetu, tačno se zna čija je.
12. **Detekcija deljenja:** upozorenje kad se jedan nalog koristi iz više država ili sa mnogo IP adresa u kratkom roku; automatsko privremeno zaključavanje uz otključavanje preko mejla.
13. **Postupak uklanjanja:** šablon za prijavu kršenja autorskih prava (Google, Facebook grupe, Telegram), uz dokaz iz vodenog žiga.

## Šta svesno NE radimo
- **Blokiranje desnog klika, kopiranja teksta ili alata za programere:** smeta kupcima, a zaobilazi se za 5 sekundi.
- **Pravi DRM (Widevine/FairPlay):** skup i komplikovan, nesrazmeran za proizvod od 29 €.
- **Obavezna lozinka i složena registracija:** suprotno našem principu jednostavnosti.

## Najjača zaštita je poslovna, ne tehnička
- **Svežina:** „Cene i redovi vožnje ažurirani za 2027." Kopija od prošle godine vredi manje od originala.
- **Pristup zauvek + ažuriranja:** kupac dobija nove verzije i nove video dodatke, a piratska kopija ne.
- **Cena:** na 19–39 € većini ljudi se ne isplati da traže piratsku kopiju.
- **Zajednica:** pitanja ekipi i ekskluzivni dodaci samo za kupce (kasnije).

## Preporuka
Odmah uraditi **Fazu 1** (sve je u našem kodu, bez troškova). **Fazu 2** uraditi pre prvog pravog lansiranja, kad se otvore nalozi. **Fazu 3** samo ako se kopije zaista pojave.
