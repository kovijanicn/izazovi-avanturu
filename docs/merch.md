# Merch: izlog za partnersku firmu

## Model poslovanja (odluka art direktora)
- **Digitalni blueprintovi** se prodaju preko firme art direktora (Lemon Squeezy, kao do sada).
- **Merch** proizvodi, pakuje, fiskalizuje i **naplaćuje partnerska firma** (proizvođač garderobe). Ona je prodavac za merch.
- Naš sajt je za merch samo **izlog i prijem porudžbina**: prikaz proizvoda, korpa, podaci kupca. Novac za merch ne prolazi kroz nas.
- Partner prati i obrađuje porudžbine preko **partnerske konzole** na našem sajtu, a kasnije i preko **API-ja**.
- Digitalno i merch se nikad ne mešaju u istoj korpi (različiti prodavci, različito plaćanje).

## Šta kupac vidi
1. **Početna:** glavna navigacija ima stavke **„Rute" | „Merch" | „Moja putovanja"** (telefon: donja traka; veći ekrani: gornja traka). Podrazumevano „Rute". Prikazuje se dok korisnik pregleda ponudu (nije na stranicama materijala).
2. **Merch početna (`/merch`):** ista scena kao početna (vrteška ili mreža velikih kartica proizvoda u stilu B), naslov „Merch", kratka rečenica „Izrađuje i šalje [Partner d.o.o.]".
3. **Stranica proizvoda (`/merch/[slug]`):**
   - galerija;
   - naziv i cena;
   - izbor boje (krugovi sa nazivom);
   - izbor veličine (velika dugmad sa slovom, rasprodate precrtane);
   - „Tabela veličina" (sheet sa merama u cm);
   - stanje („Na stanju" / „Izrađuje se po porudžbini, 5–7 dana");
   - isporuka i povraćaj u dve rečenice;
   - lepljivo dugme **„Dodaj u korpu"** na telefonu.
4. **Korpa:** posle „Dodaj u korpu" kratka potvrda (toast) i broj na ikonici korpe; korpa se NE otvara sama. Korpa je **posebna stranica** (`/merch/korpa`), jer je starijim kupcima jasnija od fioke: stavke, količina, cena isporuke unapred, ukupno, „Nastavi na porudžbinu".
5. **Porudžbina (`/merch/porudzbina`), jedna stranica, bez naloga:**
   - ime i prezime, telefon, email;
   - adresa, grad, poštanski broj;
   - napomena;
   - način plaćanja;
   - potvrda uslova partnera;
   - dugme **„Poruči"**.
6. **Potvrda:** broj porudžbine, šta sledi („Partner će te kontaktirati / paket stiže za X dana"), mejl potvrde. Stranica `/merch/porudzbina/[id]` prikazuje status (token iz mejla, bez naloga).

## Plaćanje (preko partnera)
Podržati načine koje partner uključi u konzoli:
- **Pouzećem** (podrazumevano): kupac plaća kuriru. Partner fiskalizuje.
- **Link za plaćanje od partnera:** posle porudžbine partner u konzoli ubaci link svoje naplate (kartica / IPS), a kupac ga dobija mejlom i vidi ga na stranici statusa.
- **Uplata na račun / IPS QR:** prikaz podataka partnera (opciono, ako partner to želi).

Mi ne čuvamo podatke kartica i ne izdajemo račune za merch.

## UX pravila iz istraživanja (Baymard, Shopify Horizon, kreatorske prodavnice)
- Mreža: 2 kolone na telefonu; kartica = fotografija, naziv, cena. Rasprodato ostaje vidljivo sa oznakom „Rasprodato".
- Veličine kao velika dugmad, nikad padajući meni. Tabela veličina u cm.
- **Bez skrivenih troškova:** cena i rok isporuke vidljivi na stranici proizvoda, u korpi i u porudžbini (najčešći razlog odustajanja).
- **Bez naloga** pri porudžbini (18% kupaca odustaje kad se traži nalog). Email je opcioni ako kupac ostavi telefon; tada nema mejla, samo SMS/poziv partnera.
- Jedna stranica za porudžbinu, plaćanje kao radio dugmad, rezime pre slanja.
- Bez pretrage i filtera dok je manje od ~20 proizvoda.

## Obaveštenja partneru
Nova porudžbina → mejl partneru + (opciono) Telegram poruka (bot token u podešavanjima) + webhook ako je podešen.

## Napomena o plaćanju
Lemon Squeezy i Paddle **zabranjuju fizičku robu** (provereno). Zato merch nikad ne ide preko Lemon Squeezy-ja, nego isključivo preko partnera.

## Partnerska konzola (`/partner`)
- Prijava magic linkom; pristup imaju emailovi iz `PARTNER_EMAILS` (u demo režimu test nalog `test`/`test` ima i ovu ulogu).
- **Porudžbine:** lista sa filterom po statusu, pretraga, detalj porudžbine. Statusi:
  - Nova
  - Potvrđena
  - Čeka uplatu
  - U izradi
  - Poslata (+ broj pošiljke i kurir)
  - Isporučena
  - Otkazana
  - Vraćena
  Svaka promena statusa šalje mejl kupcu.
- **Proizvodi:** dodavanje i izmena (naziv, opis, slike, cena, boje, veličine, zalihe po varijanti ili „izrada po porudžbini", aktivan/skriven), tabela veličina.
- **Podešavanja:** podaci firme za prikaz (naziv, PIB, adresa, kontakt), dozvoljeni načini plaćanja, rok i cena isporuke, tekst uslova i povraćaja.
- **Izvoz CSV** porudžbina.
- Admin (art direktor) vidi sve isto, samo za čitanje, plus pregled prodaje.

## API za partnera (kasnije, ali osnova odmah)
- API ključevi koje admin izdaje u konzoli (heš u bazi, prikaz samo jednom).
- `GET /api/partner/v1/orders?status=&since=`, `GET /api/partner/v1/orders/[id]`, `PATCH /api/partner/v1/orders/[id]` (status, broj pošiljke, link za plaćanje), `GET/PUT /api/partner/v1/products`.
- **Webhook** ka partneru (`order.created`, `order.cancelled`) sa HMAC potpisom, URL u podešavanjima.
- Ograničenje broja zahteva, log poziva.

## Pravno
- Za merch, prodavac je partner: njegovi podaci stoje na stranici proizvoda, u porudžbini i u mejlu.
- Posebni uslovi za merch (`/merch/uslovi`, šablon sa oznakama [PRAVNA PROVERA]).
- Zakon o zaštiti potrošača (Srbija): pravo na odustanak 14 dana kod kupovine na daljinu; tekst u uslovima, provera kod pravnika.
- Podaci kupaca se dele sa partnerom: dopuniti `/privatnost`.

## Demo i seed
- 4–6 primer proizvoda (majica, duks, kačket, šolja, mapa/poster) sa placeholder slikama u stilu postojećih ilustracija, označeni kao primer.
- Partner u demo režimu: „Primer Partner d.o.o.".
- Porudžbine u demo režimu u potpisanim kolačićima ili memoriji, kao i ostalo.
