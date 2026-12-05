# Zaštita od umnožavanja (deljenja i kopiranja blueprintova)

## Status (decembar 2026)
Urađeno (kod: `src/lib/protection/**`, `src/lib/video/**`, migracija `0006_content_protection.sql`, ugovor: `docs/api-contract.md` → „Zaštita sadržaja (B9)"). Sve radi i u demo režimu bez ključeva.

| # | Mera | Status |
|---|---|---|
| 1 | Bez lozinke za kupce | ✅ već je bilo |
| 2 | Najviše 3 uređaja, četvrti odjavljuje najduže neaktivan (+ mejl), „Uređaji" i „Odjavi sve uređaje" na `/account` | ✅ |
| 3 | Vodeni žig „Pripremljeno za …" na svakoj kartici dana, ispod mape/budžeta/pakovanja i kao plutajući sloj preko videa (email sa servera) | ✅ |
| 4 | Materijali samo preko API-ja, dan po dan; limiti 300/h, 20 dana/min, 1000/dan po nalogu → privremeno zaključavanje + otključavanje mejlom | ✅ |
| 5 | Potpisani linkovi koji ističu za 1 h (Supabase Storage; u demo-u HMAC proxy) | ✅ |
| 6 | `noindex` (meta + `X-Robots-Tag`) i `robots.txt` za `/moja-putovanja/` i `/api/materials/` | ✅ |
| 7 | Uslovi: licenca za jednu osobu / jedno društvo, deljenje zabranjeno | ✅ (`/uslovi`, čeka pravnu proveru) |
| 8 | Video bez DRM-a: izbor po snimku (YouTube / Bunny Stream sa tokenom koji ističe / Vimeo privatni hash) + žig | ✅ kod; Bunny/Vimeo nalog čeka (`docs/setup-nalozi.md` → 7) |
| 9 | PDF po kupcu (email i porudžbina na svakoj strani i u metapodacima), link 10 min, najviše 5 preuzimanja | ✅ |
| 10 | Povraćaj samo u roku, bez preuzetog PDF-a i uz najviše 2 otvorena dana; vidi se u adminu (`/admin/zastita`), važi za admin povraćaj, webhook beleži | ✅ (`/povracaj`) |
| 11 | Nevidljivi otisak u tekstu dana (nevidljivi znakovi iz HMAC-a korisnika) + alat „Ko je podelio tekst?" u adminu | ✅ (sitne razlike u formulaciji: nije rađeno) |
| 12 | Detekcija deljenja: > 3 države ili > 10 IP adresa za 24 h → zaključavanje + oznaka u adminu | ✅ |
| 13 | Šablon za prijavu kršenja (ispod) | ✅ |
| – | Vercel BotID na prijavi, checkout-u i materijalima | ✅ kod, uključuje se sa `NEXT_PUBLIC_BOTID_ENABLED=1` na Vercel-u |
| – | DRM | ❌ odluka art direktora: ne radimo |

Poznata ograničenja: u demo režimu (i bez Upstash-a) brojači i zaključavanja žive u memoriji jedne serverless instance; plutajući žig ne ide preko videa u režimu celog ekrana (iframe preuzima ekran); otisak u tekstu nestaje ako neko prekuca tekst ili ga provuče kroz „očisti formatiranje" alat.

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

## DRM za video (odluka art direktora: želimo da AI agenti i skripte ne mogu lako da preuzmu video)
DRM (Widevine za Chrome/Android, FairPlay za Safari/iPhone) šifruje video tako da se dešifruje samo unutar pregledača, za tog jednog gledaoca. Posledice:
- **Preuzimanje fajla ne radi:** alati tipa yt-dlp, skripte i AI agenti (uključujući Claude sa pregledačem) dobijaju samo šifrovane delove bez ključa. To je tačno ono što hoćemo.
- **Snimanje ekrana:** na Safari/iPhone i hardverskom Widevine-u slika je crna; na slabijim uređajima (Widevine L3, većina desktop Chrome-a) snimanje ekrana se ne može potpuno sprečiti. Zato uz DRM ide i **plutajući vodeni žig sa emailom kupca**.
- **Ne pravimo ga sami:** DRM dolazi od video servisa, a mi samo menjamo plejer u `materials` delu.

Opcije (cene iz javnih izvora, decembar 2026, proveriti pre ugovora):
| Servis | DRM | Vodeni žig | Cena |
|---|---|---|---|
| **VdoCipher** | Widevine + FairPlay u svim planovima | Plutajući žig sa emailom/ID-jem uključen | Od ~149 $/god (Starter), Express ~699 $/god |
| **Bunny Stream MediaCage Enterprise** | Widevine + FairPlay | Pravimo sami preko plejera | 99 $/mes + ~0,005 $ po licenci (pokretanju) |
| Bunny Stream MediaCage Basic | Osnovno šifrovanje, nije pravi DRM | Pravimo sami | Besplatno uz Bunny Stream |

**Preporuka:** **VdoCipher Starter** za početak: pravi DRM + žig sa emailom, najniža cena za naš obim, plaća se godišnje. Bunny Enterprise ima smisla tek kod velikog broja gledanja.

## Zaštita teksta i stranica od scrapinga (AI agenti, skripte)
Ono što prijavljeni kupac vidi u pregledaču, agent na njegovom nalogu može da pročita. Zato cilj nije potpuna blokada, nego da masovno skidanje bude sporo, vidljivo i povezano sa nalogom:
- Materijali se učitavaju **dan po dan**, nema jednog zahteva koji vraća sve.
- **Ograničenje po nalogu** (npr. 300 zahteva za materijale na sat, 20 dana materijala na minut) i **dnevni limit**; preko toga privremeno zaključavanje uz otključavanje preko mejla.
- **Zaštita od botova** na nivou hostinga (Vercel Firewall / BotID) za stranice materijala i prijavu.
- **Nevidljivi otisak u tekstu** po kupcu (Faza 3), pa se iz svake skinute kopije vidi čija je.
- `noindex` i zabrana u `robots.txt` za materijale (pošteni crawleri poštuju, ali to nije zaštita od onih koji ne poštuju).

## Šta svesno NE radimo
- **Blokiranje desnog klika, kopiranja teksta ili alata za programere:** smeta kupcima, a zaobilazi se za 5 sekundi.
- **Sopstveni DRM:** ne pravimo ga sami, koristimo gotov kod video servisa (vidi gore).
- **Obavezna lozinka i složena registracija:** suprotno našem principu jednostavnosti.

## Najjača zaštita je poslovna, ne tehnička
- **Svežina:** „Cene i redovi vožnje ažurirani za 2027." Kopija od prošle godine vredi manje od originala.
- **Pristup zauvek + ažuriranja:** kupac dobija nove verzije i nove video dodatke, a piratska kopija ne.
- **Cena:** na 19–39 € većini ljudi se ne isplati da traže piratsku kopiju.
- **Zajednica:** pitanja ekipi i ekskluzivni dodaci samo za kupce (kasnije).

## Preporuka
Odmah uraditi **Fazu 1** (sve je u našem kodu, bez troškova). **Fazu 2** uraditi pre prvog pravog lansiranja, kad se otvore nalozi. **Fazu 3** samo ako se kopije zaista pojave.

## Šablon za prijavu kopije (takedown)
Uz prijavu priloži: link do kopije, link do originala (stranica putovanja), snimak ekrana kopije na kom se vidi vodeni žig ili rezultat alata „Ko je podelio tekst?" iz admina. Gde postoji formular platforme, koristi njega (Google: „Report content on Google" → Legal → Copyright; Facebook/Instagram: Intellectual Property Report Form; Telegram: dmca@telegram.org; YouTube: Copyright complaint) i nalepi tekst ispod.

### Srpski
> **Predmet: Prijava povrede autorskog prava, zahtev za uklanjanje sadržaja**
>
> Poštovani,
>
> ja, [ime i prezime], u ime [naziv pravnog lica / preduzetnika], nosioca autorskog prava na digitalnom vodiču „[naziv putovanja]" (blueprint putovanja) objavljenom na [https://izazoviavanturu.rs/trip/…], prijavljujem da je na adresi [link do kopije] bez naše dozvole objavljen naš sadržaj: [tekst dana / PDF / video lekcije / mape].
>
> Sadržaj je zaštićen autorskim pravom i prodaje se kao lična licenca jednom kupcu. Kopija nosi naš vodeni žig kupca [i/ili nevidljivi otisak], što dokazuje da potiče iz naše plaćene platforme (prilog: snimak ekrana).
>
> Molimo da sadržaj uklonite ili onemogućite pristup njemu. Izjavljujem u dobroj veri da upotreba opisanog sadržaja nije odobrena od nosioca prava, njegovog zastupnika ni zakonom, i da su podaci u ovoj prijavi tačni, a da sam ovlašćen da postupam u ime nosioca prava.
>
> [Ime i prezime], [funkcija]
> [Naziv, adresa, MB/PIB]
> [email], [telefon]
> [datum], potpis: [ime i prezime]

### English
> **Subject: Copyright infringement notice, request for removal**
>
> Hello,
>
> I, [full name], on behalf of [company name], the copyright owner of the digital travel guide "[trip name]" (travel blueprint) published at [https://izazoviavanturu.rs/trip/…], report that our content ([day-by-day text / PDF / video lessons / maps]) has been published without our permission at: [URL of the copy].
>
> The content is protected by copyright and sold as a personal licence to a single buyer. The copy carries our buyer watermark [and/or invisible text fingerprint], which proves it was taken from our paid platform (screenshot attached).
>
> Please remove or disable access to this material. I have a good faith belief that the use of the material described above is not authorized by the copyright owner, its agent, or the law. The information in this notice is accurate and, under penalty of perjury, I am authorized to act on behalf of the copyright owner.
>
> [Full name], [title]
> [Company, address, registration number]
> [email], [phone]
> [date], signature: [full name]

Posle uklanjanja: u adminu (`/admin/zastita`) proveri kupca, zaključaj nalog ako je potrebno i, po uslovima korišćenja, opozovi pristup bez povraćaja. [PRAVNA PROVERA: opoziv pristupa zbog kršenja licence]
