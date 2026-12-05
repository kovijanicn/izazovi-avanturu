# Vodič za naloge: Supabase, Lemon Squeezy, Resend, Vercel, domen

Ovaj vodič je za tebe (art direktor), bez programiranja. Sajt već radi u **demo režimu** (lažna prijava i lažno plaćanje). Kad urediš korake ispod i uneseš vrednosti u Vercel, sajt prelazi na pravu bazu, prava plaćanja i prave mejlove. Kod ne treba menjati.

## Nekoliko reči unapred
- **Nalog / servis**: Supabase čuva bazu i korisnike, Lemon Squeezy naplaćuje, Resend šalje mejlove, Vercel pokreće sajt.
- **Ključ (API key)**: dugačka lozinka kojom se naš sajt predstavlja servisu. Nikome je ne šalji, ne stavljaj u mejl ni u chat. Unosi se samo u Vercel.
- **Env promenljiva** (environment variable): podešavanje sajta u obliku *ime = vrednost*, npr. `EMAIL_FROM = Izazovi avanturu <kupovina@izazoviavanturu.rs>`. Sve ih unosiš na jednom mestu u Vercel-u (korak 5).
- **Webhook**: automatska poruka koju Lemon Squeezy šalje našem sajtu kad neko plati, da bi kupac odmah dobio pristup.
- **DNS**: „adresar" domena kod firme gde si kupio domen. Tamo se dodaje nekoliko redova da bi mejlovi i sajt radili na tvom domenu.

Preporučen redosled: **1 → 2 → 3 → 4 → 5 → 6**. Uz svaki korak piši vrednosti u privremenu belešku (npr. menadžer lozinki), pa ih na kraju preneseš u Vercel.

Ispod se domen označava kao `izazoviavanturu.rs`. Ako je tvoj drugačiji, svuda stavi svoj.

---

## 1. Supabase (baza, korisnici, PDF fajlovi)

### 1.1 Projekat
1. Otvori https://supabase.com i klikni **Start your project**, prijavi se (najlakše preko GitHub ili Google naloga).
2. Klikni **New project**.
3. **Name**: `izazovi-avanturu`. **Database Password**: klikni **Generate a password** i sačuvaj ga u belešku (treba retko, ali ne može da se vidi ponovo).
4. **Region**: `Central EU (Frankfurt)` (najbliže Srbiji, brži sajt).
5. Plan **Free** je dovoljan za početak. Klikni **Create new project** i sačekaj 1–2 minuta.

### 1.2 Ključevi
1. U levom meniju: **Project Settings** (zupčanik) → **API** (negde piše **Data API** / **API Keys**).
2. Prepiši u belešku:
   | Šta piše u Supabase-u | Ime u Vercel-u |
   |---|---|
   | **Project URL** (oblika `https://abcd1234.supabase.co`) | `NEXT_PUBLIC_SUPABASE_URL` |
   | **anon / public** ključ (ili **Publishable key**) | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
   | **service_role** ključ (ili **Secret key**; klikni **Reveal**) | `SUPABASE_SERVICE_ROLE_KEY` |
3. Pažnja: `service_role` ključ ima pun pristup bazi. Unosi se **samo** u Vercel, nigde drugde.

### 1.3 Tabele (migracije)
„Migracije" su SQL fajlovi koji prave tabele. Pokreću se jednom, redom.
1. U levom meniju: **SQL Editor** → **New query**.
2. Na GitHub-u projekta otvori fajl `supabase/migrations/0001_init.sql`, klikni **Copy raw file** (ikonica dva kvadratića), nalepi u SQL Editor i klikni **Run**. Dole treba da piše **Success**.
3. Ponovi za `0002_email_checkout.sql`, `0003_materials.sql`, `0004_admin.sql`, `0005_discounts.sql`, **tim redom**, svaki put u novom query-ju.
4. Na kraju isto za `supabase/seed.sql`: ubacuje 5 putovanja, primer materijale (označene kao „Primer sadržaja") i primer kodove za popust.
5. Provera: **Table Editor** → tabela `trips` treba da ima 5 redova.

Ako neki korak javi grešku, ne pokreći sledeći; pošalji snimak ekrana programeru.

### 1.4 Prijava (Auth): email
1. Levi meni: **Authentication** → **Sign In / Providers** (ranije: **Providers**) → **Email**.
2. Uključi **Enable Email provider**. **Confirm email** može ostati uključen.
3. **Email OTP Expiration** (koliko dugo važi link iz mejla): upiši `86400` (24 sata). Ovo je link „Otvori materijale" iz mejla posle kupovine.
4. Klikni **Save**.

### 1.5 Adrese za povratak (Redirect URLs)
Supabase dozvoljava povratak samo na adrese koje ovde upišeš.
1. **Authentication** → **URL Configuration**.
2. **Site URL**: `https://izazoviavanturu.rs` (dok nemaš domen: adresa sa Vercel-a, npr. `https://izazovi-avanturu.vercel.app`).
3. **Redirect URLs** → **Add URL**, dodaj svaku posebno:
   - `https://izazoviavanturu.rs/auth/callback`
   - `https://izazoviavanturu.rs/auth/confirm`
   - `https://izazovi-avanturu.vercel.app/**` (Vercel adresa; zvezdice znače „sve stranice ispod")
   - `http://localhost:3000/**` (za programera, lokalno)
4. **Save**.

### 1.6 Prijava preko Google-a (opciono, može kasnije)
1. Otvori https://console.cloud.google.com → napravi projekat `Izazovi avanturu`.
2. **APIs & Services** → **OAuth consent screen**: tip **External**, ime aplikacije `Izazovi avanturu`, tvoj email za podršku, sačuvaj.
3. **APIs & Services** → **Credentials** → **Create credentials** → **OAuth client ID** → tip **Web application**.
4. Pod **Authorized redirect URIs** dodaj: `https://<tvoj-ref>.supabase.co/auth/v1/callback` (tačnu adresu vidiš u Supabase-u: **Authentication** → **Sign In / Providers** → **Google**, polje **Callback URL**).
5. Kopiraj **Client ID** i **Client secret**.
6. U Supabase-u: **Authentication** → **Sign In / Providers** → **Google** → uključi, nalepi Client ID i Client secret → **Save**.

### 1.7 PDF-ovi za offline (kad budu gotovi)
1. **Storage** → bucket **materials** (napravila ga je migracija; privatan je, to je ispravno).
2. **Upload file**, npr. u fasciklu `rosa-khutor/` fajl `blueprint.pdf`.
3. U admin delu sajta, kod tog putovanja u polje **PDF** upiši putanju: `rosa-khutor/blueprint.pdf`. Kupci dobijaju privremeni link (važi 1 sat), ostali ne mogu da ga otvore.

---

## 2. Lemon Squeezy (naplata)

Lemon Squeezy naplaćuje karticom, obračunava PDV za kupce iz EU i isplaćuje tebi. Prvo sve radiš u **Test mode** (lažne kartice), pa tek onda uživo.

### 2.1 Nalog i prodavnica
1. Otvori https://lemonsqueezy.com → **Get started**, napravi nalog.
2. Napravi prodavnicu (store): ime `Izazovi avanturu`, valuta **EUR**.
3. **Settings** → **Payouts**: unesi podatke za isplatu (banka ili PayPal) i proveri da li je tvoja zemlja podržana. Bez ovoga Lemon Squeezy neće aktivirati prodavnicu za prava plaćanja.
4. Gore desno uključi **Test mode** (prekidač). Sve dalje radi u test modu.

### 2.2 Proizvod (jedan za sva putovanja)
Sajt sam šalje naziv i cenu putovanja, pa ti treba samo **jedan** proizvod.
1. **Store** → **Products** → **+ New product**.
2. **Name**: `Blueprint putovanja`. **Pricing**: **Single payment**, cena npr. `29` EUR (sajt je ionako zamenjuje cenom putovanja).
3. Bez fajlova za preuzimanje (pristup daje naš sajt). **Publish**.
4. ID varijante: otvori proizvod → kod varijante klikni **⋯** → **Copy ID** (broj, npr. `123456`) → u belešku kao `LEMONSQUEEZY_VARIANT_ID`.

### 2.3 Broj prodavnice i ključ
1. **Settings** → **Stores**: pored imena prodavnice piše broj, npr. `#54321`. Upiši samo cifre (`54321`) kao `LEMONSQUEEZY_STORE_ID`.
2. **Settings** → **API** → **+** (Create API key), ime `vercel` → kopiraj ključ odmah (prikazuje se samo jednom) → `LEMONSQUEEZY_API_KEY`.

### 2.4 Webhook (obaveštenje o uplati)
1. Smisli tajnu reč za potpis: dugačak nasumičan niz od bar 32 znaka (npr. iz menadžera lozinki, bez razmaka). To je `LEMONSQUEEZY_WEBHOOK_SECRET`.
2. **Settings** → **Webhooks** → **+**.
3. **Callback URL**: `https://izazoviavanturu.rs/api/webhooks/payment` (dok nemaš domen: Vercel adresa + `/api/webhooks/payment`).
4. **Signing secret**: nalepi tajnu reč iz koraka 1.
5. Štikliraj događaje **order_created** i **order_refunded**. **Save**.

### 2.5 Kodovi za popust
Kodove (npr. `PRVIH100` −20 %) pravi naš sajt (tabela `discount_codes` u Supabase-u, kasnije kroz admin). Kod koji postoji samo u Lemon Squeezy-ju (**Store** → **Discounts**) takođe radi, ali se popust vidi tek na stranici za plaćanje. Preporuka: drži kodove na jednom mestu, u našoj tabeli.

### 2.6 Prelazak na prava plaćanja
Kad test kupovina prođe (korak 6): isključi **Test mode**, ponovo napravi API ključ i webhook (u Lemon Squeezy-ju su odvojeni za test i uživo) i zameni vrednosti u Vercel-u.

---

## 3. Resend (mejlovi)

Šalje mejl posle kupovine („Otvori materijale"), mejl za prijavu i mejl o povraćaju novca.

1. Otvori https://resend.com → **Sign up**.
2. **Domains** → **Add Domain** → upiši `izazoviavanturu.rs`, region **EU (Ireland)** ako je ponuđen.
3. Resend pokaže 3–4 reda (tip **MX**, **TXT**, ponekad **CNAME**) sa poljima **Name** i **Value**.
4. Uloguj se kod firme gde si kupio domen → podešavanja **DNS** (ponekad „DNS zone" ili „Upravljanje DNS zapisima") → dodaj svaki red tačno kako piše u Resend-u (tip, ime, vrednost).
5. Vrati se u Resend → **Verify DNS Records**. Provera traje od nekoliko minuta do nekoliko sati; status treba da postane **Verified**.
6. **API Keys** → **Create API Key**, ime `vercel`, dozvola **Sending access** → kopiraj ključ → `RESEND_API_KEY`.
7. Adresa pošiljaoca: `EMAIL_FROM` = `Izazovi avanturu <kupovina@izazoviavanturu.rs>` (deo posle @ mora biti tvoj potvrđeni domen; sanduče `kupovina@` ne mora da postoji).
8. Opciono: `EMAIL_REPLY_TO` = adresa na koju stvarno čitaš poštu (npr. `info@izazoviavanturu.rs`), da odgovori kupaca stignu tebi.

Opciono, da i Supabase-ovi mejlovi (npr. Google prijava ne šalje mejl, ali potvrda naloga može) idu sa tvog domena: Supabase → **Authentication** → **Emails** → **SMTP Settings** → uključi; Host `smtp.resend.com`, Port `465`, User `resend`, Password = `RESEND_API_KEY`, Sender = ista adresa kao `EMAIL_FROM`.

---

## 4. Domen na Vercel-u

1. Vercel → projekat `izazovi-avanturu` → **Settings** → **Domains** → **Add** → `izazoviavanturu.rs` (i `www.izazoviavanturu.rs`, Vercel ponudi preusmerenje).
2. Vercel prikaže šta da dodaš u DNS (obično red tipa **A** sa vrednošću `76.76.21.21` za glavni domen i **CNAME** `cname.vercel-dns.com` za `www`). Dodaj ih kod registra domena, isto kao u koraku 3.4.
3. Kad Vercel pokaže **Valid Configuration**, sajt radi na domenu (sertifikat za https se pravi sam).
4. Posle toga ažuriraj: Supabase **Site URL** i **Redirect URLs** (1.5), Lemon Squeezy webhook URL (2.4) i `NEXT_PUBLIC_SITE_URL` u Vercel-u (5).

---

## 5. Vercel: unos svih vrednosti

1. Vercel → projekat → **Settings** → **Environment Variables**.
2. Za svaki red iz tabele: u **Key** upiši ime (tačno, velikim slovima), u **Value** vrednost, štikliraj **Production** (i **Preview** ako tako piše u tabeli) → **Save**.

| Ime (Key) | Vrednost | Odakle | Production / Preview |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://abcd1234.supabase.co` | 1.2 | oba |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable ključ | 1.2 | oba |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role / secret ključ | 1.2 | oba |
| `PAYMENT_PROVIDER` | `lemonsqueezy` | – | oba |
| `LEMONSQUEEZY_API_KEY` | API ključ | 2.3 | oba |
| `LEMONSQUEEZY_STORE_ID` | samo cifre, npr. `54321` | 2.3 | oba |
| `LEMONSQUEEZY_VARIANT_ID` | npr. `123456` | 2.2 | oba |
| `LEMONSQUEEZY_WEBHOOK_SECRET` | tajna reč iz 2.4 | 2.4 | oba |
| `RESEND_API_KEY` | `re_...` | 3.6 | oba |
| `EMAIL_FROM` | `Izazovi avanturu <kupovina@izazoviavanturu.rs>` | 3.7 | oba |
| `EMAIL_REPLY_TO` | npr. `info@izazoviavanturu.rs` (opciono) | 3.8 | oba |
| `NEXT_PUBLIC_SITE_URL` | `https://izazoviavanturu.rs` (bez `/` na kraju) | 4 | samo Production |
| `ADMIN_EMAILS` | tvoj email, više njih odvojeno zarezom | – | oba |
| `DEMO_SECRET` | nasumičan niz od bar 32 znaka (drugačiji od webhook tajne) | – | oba |
| `PROTECTION_SECRET` | nasumičan niz od bar 32 znaka (treći, drugačiji); **ne menjaj ga posle**, jer od njega zavise otisci u tekstu | 7.1 | oba |

3. Posle unosa: **Deployments** → poslednji deploy → **⋯** → **Redeploy**. Vrednosti počinju da važe tek posle novog deploy-a.

Šta se dešava sa demo režimom: čim su `NEXT_PUBLIC_SUPABASE_URL` i `NEXT_PUBLIC_SUPABASE_ANON_KEY` uneti, demo se sam isključuje (nestaje oznaka „Demo", lažna prijava i lažno plaćanje). Ako želiš da Preview ostane demo, ne štikliraj **Preview** za Supabase promenljive.

Opciono, za velike akcije (više od ~1000 posetilaca istovremeno): besplatan Upstash Redis (https://upstash.com → **Create database** → region Frankfurt → kartica **REST API**) → `UPSTASH_REDIS_REST_URL` i `UPSTASH_REDIS_REST_TOKEN`. Tada je zaštita od spama zajednička za ceo sajt. Bez njih sajt radi normalno.

---

## 6. Provera (test kupovina)

Dok je Lemon Squeezy u **Test mode**:
1. Otvori sajt u privatnom prozoru, izaberi putovanje, klikni **Kupi**, upiši svoj email.
2. Na stranici za plaćanje koristi test karticu `4242 4242 4242 4242`, bilo koji budući datum, bilo koji CVC.
3. Posle plaćanja treba da:
   - te sajt vrati na stranicu sa porukom „Proveri mejl",
   - za minut stigne mejl „Uplata je prošla" sa dugmetom **Otvori materijale**,
   - klik na dugme te prijavi i otvori materijale.
4. U Lemon Squeezy-ju: **Settings** → **Webhooks** → tvoj webhook → poslednja isporuka ima status **200**.
5. U Supabase-u: **Table Editor** → `purchases` ima novi red sa `status = paid`, a `access_grants` red za taj email.
6. Povraćaj: u Lemon Squeezy-ju otvori porudžbinu → **Refund**. Stiže mejl „Novac je vraćen", a materijali više nisu dostupni.

Ako sve prođe, pređi na prava plaćanja (2.6).

## Kad nešto ne radi
| Šta vidiš | Najčešći uzrok |
|---|---|
| Sajt i dalje piše „Demo" | Nije urađen **Redeploy** posle unosa vrednosti (5.3), ili je pogrešno ime promenljive. |
| Plaćanje prošlo, a mejl nije stigao | Domen u Resend-u nije **Verified** (3.5) ili `EMAIL_FROM` nije sa tog domena. |
| Plaćanje prošlo, a pristupa nema | Webhook ne vraća 200: proveri URL (2.4.3) i da je ista tajna reč u Lemon Squeezy-ju i u `LEMONSQUEEZY_WEBHOOK_SECRET`. |
| Link iz mejla vodi na „Link je istekao" | Link je već iskorišćen ili je stariji od 24 h (1.4.3). Na stranici za prijavu traži novi. |
| Klik na **Kupi** javlja grešku | Proveri `LEMONSQUEEZY_STORE_ID` (samo cifre) i `LEMONSQUEEZY_VARIANT_ID`, i da je proizvod objavljen. |
| Admin javlja „Samo čitanje" | Nedostaje `SUPABASE_SERVICE_ROLE_KEY`. |
| Admin javlja „nemaš pristup" | Tvoj email nije u `ADMIN_EMAILS` (ili se razlikuje u pisanju). |

---

## 7. Zaštita sadržaja (vodeni žig, video, PDF, botovi)
Sve iz `docs/zastita-sadrzaja.md` već radi bez novih naloga: vodeni žig sa emailom kupca, najviše 3 uređaja, ograničenja i zaključavanje sa otključavanjem preko mejla, PDF po kupcu, nevidljivi otisak u tekstu i pravilo za povraćaj. Za Supabase pokreni i migraciju `supabase/migrations/0006_content_protection.sql` (isto kao 0001–0005, SQL Editor → Run).
Ovo ispod je **opciono**, kad odlučiš da video premestiš sa YouTube-a ili uključiš zaštitu od botova.

### 7.1 Tajni ključ zaštite
`PROTECTION_SECRET`: napravi nasumičan niz (npr. menadžer lozinki → „generate", 40 znakova) i upiši ga u Vercel (tabela u koraku 5). Koristi se za nevidljivi otisak kupca u tekstu, potpisane linkove i kolačić uređaja. Ako se promeni, stari otisci se više ne prepoznaju.

### 7.2 Bunny Stream (privatni video, preporuka)
1. https://bunny.net → **Sign up** → **Stream** → **Add Video Library** (ime: `izazovi-avanturu`, region Evropa).
2. Otpremi snimak (**Upload**). Kad se obradi, kopiraj **Video ID** (GUID, npr. `3f2a…`).
3. Biblioteka → **API**: zapiši **Library ID** (broj).
4. Biblioteka → **Security**:
   - **Enable Token Authentication** → uključi. Ispod se vidi **Token Authentication Key**: zapiši ga.
   - **Allowed Domains**: dodaj `izazoviavanturu.rs` (i Vercel preview domen ako želiš da radi i tamo).
   - **Block direct url file access** → uključi.
5. Vercel promenljive: `BUNNY_STREAM_LIBRARY_ID` = broj iz koraka 3, `BUNNY_STREAM_TOKEN_KEY` = ključ iz koraka 4 (oba za Production i Preview). Redeploy.
6. U adminu, u JSON-u materijala, za taj video upiši `"provider": "bunny"` i `"videoId": "<GUID>"`.

Sajt tada pravi link za plejer koji važi 1 sat i radi samo za prijavljenog kupca; preko plejera luta email kupca. Bez ključeva video sa `provider: "bunny"` javlja „Video trenutno nije dostupan".

### 7.3 Vimeo (alternativa)
1. Vimeo plan koji dozvoljava privatne snimke (Starter ili jači).
2. Snimak → **Privacy** → **Unlisted** (ili „Hide from Vimeo") i **Embed: Specific domains** → `izazoviavanturu.rs`.
3. Iz linka za deljenje `https://vimeo.com/123456789/abcdef1234` uzmi id i hash, pa u JSON materijala upiši `"provider": "vimeo"`, `"videoId": "123456789:abcdef1234"`.
Vimeo nema linkove koji ističu; zaštitu daju zabrana na drugim domenima i privatni hash. Nisu potrebne promenljive u Vercel-u.

### 7.4 YouTube
Ostaje za besplatne epizode i primere (`"provider": "youtube"`). Nemoj stavljati plaćene lekcije kao „unlisted" na YouTube: link može da otvori svako.

### 7.5 Vercel BotID (zaštita od botova)
1. Vercel → projekat → **Firewall** → **Rules** → uključi **Vercel BotID** (Deep Analysis je jači, ali se naplaćuje po proveri; osnovni nivo je dovoljan za početak).
2. Vercel promenljiva `NEXT_PUBLIC_BOTID_ENABLED` = `1` (Production), pa Redeploy.
Štiti prijavu, checkout i materijale; bot dobija „pristup odbijen". Lokalno i bez ove promenljive ne radi ništa. Proveri na produkciji: obična kupovina i prijava moraju da rade kao pre.

### 7.6 Limiti (po potrebi)
Podrazumevano: 300 zahteva za materijale na sat, 20 dana na minut, 1000 dnevno, najviše 3 države ili 10 IP adresa za 24 h, 3 uređaja, garancija 14 dana. Menjaju se promenljivama `MATERIALS_LIMIT_HOUR`, `MATERIALS_LIMIT_DAYS_PER_MIN`, `MATERIALS_LIMIT_DAILY`, `SHARING_MAX_COUNTRIES`, `SHARING_MAX_IPS`, `MAX_DEVICES`, `REFUND_GUARANTEE_DAYS`. Za deljene limite preko svih Vercel instanci preporučen je Upstash (korak 5).
