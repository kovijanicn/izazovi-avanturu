-- Seed podaci. GENERISANO iz src/lib/db/seed-data.ts, seed-materials.ts i seed-discounts.ts.
-- Ne menjaj ručno: izmeni TS fajlove pa pokreni
--   node --experimental-strip-types supabase/generate-seed.mjs
-- Pokretanje: supabase db reset (lokalno) ili SQL Editor u Supabase-u (vidi supabase/README.md).
-- Materijali za rosa-khutor i stara-planina su PRIMER SADRŽAJA (materials_example = true).
-- offroad-bih je pravi sadržaj (moduli + preuzimanja); PDF-ove posebno postaviti u bucket materials
-- (putanje iz trip_downloads.storage_path, lokalne kopije u content/materials/).

insert into public.trips (
  id, slug, title, region, country, date_label, cover_image, gallery,
  summary, description_md, includes, agency_price_cents, diy_budget_cents, price_cents,
  sale_price_cents, sale_ends_at, currency, stats, youtube_url, sort_order, published,
  preview_day, maps_url, pdf_path, materials_example, facts, coming_soon_md, trailer
) values
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000006',
    'offroad-bih',
    'Offroad BiH',
    'Sarajevo → Mostar',
    'Bosna i Hercegovina',
    '6–8 dana · 530 km',
    '/images/trips/offroad-bih/cover.jpg',
    array['/images/trips/offroad-bih/gallery-1.jpg', '/images/trips/offroad-bih/gallery-2.jpg', '/images/trips/offroad-bih/gallery-3.jpg', '/images/trips/offroad-bih/gallery-4.jpg', '/images/trips/offroad-bih/gallery-5.jpg', '/images/trips/offroad-bih/gallery-6.jpg']::text[],
    '530 km od Sarajeva do Mostara, 70% makadamom. Laka ruta za početnike sa 4×4 vozilom, bez blokada diferencijala.',
    '## Sarajevo → Mostar, van asfalta

Ruta od 530 km, od čega je 70% makadam, bez skretanja sa puta. Laka je i pogodna za početnike; potrebno je 4×4 vozilo, blokade diferencijala nisu potrebne. Našim tempom traje 8 dana, a može i za 6.',
    array['9 videa: uvod, 6 poglavlja i Dan 1–2', '4 PDF-a za preuzimanje i štampu', 'GPX fajlovi rute', 'Spisak preporučene opreme', 'Dani 3–8 stižu kao dopuna']::text[],
    0,
    0,
    3900,
    null,
    null,
    'EUR',
    '[{"icon":"distance","value":"530 km","label":"Ukupna dužina"},{"icon":"terrain","value":"70% van asfalta","label":"Van asfalta"},{"icon":"days","value":"6–8 dana","label":"Trajanje"},{"icon":"vehicle","value":"4×4","label":"Vozilo"}]'::jsonb,
    null,
    0,
    true,
    null,
    null,
    null,
    false,
    '[{"title":"Ukupna dužina","value":"530 km","note":"Sarajevo → Mostar"},{"title":"Van asfalta","value":"70%","note":"makadam, bez skretanja sa puta"},{"title":"Trajanje","value":"6–8 dana","note":"našim tempom: 8 dana"},{"title":"Težina","value":"Laka","note":"pogodna za početnike"},{"title":"Vozilo","value":"4×4","note":"blokade diferencijala nisu potrebne"},{"title":"Sezona","value":"maj – sept.","note":"najstabilnije: jun – avgust"}]'::jsonb,
    'Dani 3–8 (Treskavica, Kalinovik, Zelengora, Velež … do Mostara): video i PDF stižu uskoro, kao dopuna ovog vodiča.',
    '{"loopSrc":"/video/offroad-bih/trailer-loop-720.mp4","fullSrc":"/video/offroad-bih/trailer-1080.mp4","verticalSrc":"/video/offroad-bih/trailer-vertical-1080.mp4","poster":"/video/offroad-bih/trailer-poster.jpg"}'::jsonb),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000001',
    'rosa-khutor',
    'Rosa Khutor',
    'Krasnodar',
    'Rusija',
    '8 dana · 3 ski centra',
    '/images/trips/rosa-khutor/cover.jpg',
    array['/images/trips/rosa-khutor/gallery-1.jpg', '/images/trips/rosa-khutor/gallery-2.jpg', '/images/trips/rosa-khutor/gallery-3.jpg']::text[],
    'Skijanje na olimpijskim stazama iznad Crnog mora, za manje od cene jednog vikenda u Alpima.',
    '## Kavkaz na skijama

Rosa Khutor, Gazprom Laura i Krasnaja Poljana: tri ski centra iznad Sočija, izgrađena za Zimske olimpijske igre 2014. Snimali smo osam dana i prošli sve što vredi.

### Šta je u blueprintu
- **Ruta dan po dan**: kojim redom ići na centre da izbegneš gužve na žičarama.
- **Ski pasovi**: kako kupiti online i uštedeti do 30%.
- **Smeštaj**: Estosadok umesto Rosa Khutor sela, isti pristup stazama za pola cene.
- **Prevoz**: aerodrom Soči → Krasnaja Poljana vozom „Lastočka" za nekoliko evra.

### Za koga je
Za skijaše srednjeg nivoa naviše. Početnici imaju odlične plave staze na Rosa Plato.',
    array['Ruta za 8 dana sa mapama (GPX)', 'Spisak smeštaja sa cenama i kontaktima', 'Vodič za ski pasove i iznajmljivanje opreme', 'Neobjavljeni snimci sa staza', 'Budžet tabela (Google Sheets)']::text[],
    240000,
    52000,
    4900,
    2900,
    '2027-01-03T22:59:59.000Z'::timestamptz,
    'EUR',
    '[{"icon":"altitude","value":"2.320 m","label":"Najviša tačka"},{"icon":"temperature","value":"−12 °C","label":"Prosečna temperatura"},{"icon":"snow","value":"77 km","label":"Ukupna dužina staza"},{"icon":"budget","value":"520 €","label":"Budžet samostalno"}]'::jsonb,
    null,
    1,
    true,
    1,
    'https://www.google.com/maps/dir/Sochi+International+Airport/Esto-Sadok/Rosa+Khutor/',
    null,
    true,
    '[]'::jsonb,
    null,
    null),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000002',
    'stara-planina',
    'Stara planina',
    'Istočna Srbija',
    'Srbija',
    '4 dana · Babin zub i Midžor',
    '/images/trips/stara-planina/cover.jpg',
    array['/images/trips/stara-planina/gallery-1.jpg', '/images/trips/stara-planina/gallery-2.jpg', '/images/trips/stara-planina/gallery-3.jpg']::text[],
    'Najviši vrh Srbije, vodopadi Tupavica i Pilj i sela u kojima vreme stoji. Vikend za koji ti ne treba pasoš.',
    '## Krov Srbije

Četiri dana po Staroj planini: uspon na Midžor (2.169 m), vodopadi Tupavica i Kopren, selo Dojkinci i noćenje u etno kući.

### Šta je u blueprintu
- **Staze**: tri pešačke rute sa GPX tragovima i težinom.
- **Smeštaj**: etno kuće u Dojkincima i Senokosu.
- **Hrana**: gde se jede jagnjetina ispod sača i pirotski kačkavalj.
- **Kada ići**: jun–septembar za vodopade, januar–mart za skijanje na Babinom zubu.',
    array['Tri pešačke rute (GPX)', 'Spisak etno smeštaja', 'Lista opreme za planinu', 'Budžet tabela']::text[],
    38000,
    9000,
    2900,
    null,
    null,
    'EUR',
    '[{"icon":"altitude","value":"2.169 m","label":"Najviša tačka"},{"icon":"distance","value":"54 km","label":"Pešačenje ukupno"},{"icon":"days","value":"4 dana","label":"Trajanje"},{"icon":"budget","value":"90 €","label":"Budžet samostalno"}]'::jsonb,
    null,
    2,
    true,
    1,
    'https://www.google.com/maps/dir/Beograd/Pirot/Dojkinci/Babin+Zub/',
    null,
    true,
    '[]'::jsonb,
    null,
    null),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000003',
    'balkanski-road-trip',
    'Durmitor i Sutjeska',
    'Bosna i Hercegovina · Crna Gora',
    'Balkan',
    '9 dana · 2 zemlje',
    '/images/trips/balkanski-road-trip/cover.jpg',
    array['/images/trips/balkanski-road-trip/gallery-1.jpg', '/images/trips/balkanski-road-trip/gallery-2.jpg', '/images/trips/balkanski-road-trip/gallery-3.jpg']::text[],
    'Autom od Višegrada do Kotora: Sutjeska, Durmitor, kanjon Tare i Boka. Najlepši putevi regiona u jednoj ruti.',
    '## Road trip kroz kanjone

Devet dana, 1.240 km i dve granice. Krećemo iz Beograda preko Višegrada, kroz Nacionalni park Sutjeska do Durmitora, pa spuštamo serpentinama do Boke kotorske.

### Šta je u blueprintu
- **Ruta**: dnevne etape sa vremenom vožnje i stajalištima za fotografisanje.
- **Granice**: koji prelazi su najbrži i šta ti treba za auto (zeleni karton).
- **Rafting na Tari**: provereni kampovi i realne cene.
- **Smeštaj**: brvnare na Žabljaku, apartmani u Perastu.',
    array['Ruta 1.240 km po etapama (Google Maps + GPX)', 'Vodič za granične prelaze', 'Spisak kampova za rafting', 'Smeštaj sa cenama', 'Budžet tabela za 2 osobe']::text[],
    140000,
    32000,
    3900,
    null,
    null,
    'EUR',
    '[{"icon":"distance","value":"1.240 km","label":"Ukupna kilometraža"},{"icon":"countries","value":"2 zemlje","label":"Broj zemalja"},{"icon":"days","value":"9 dana","label":"Trajanje"},{"icon":"budget","value":"320 €","label":"Budžet samostalno"}]'::jsonb,
    null,
    3,
    true,
    null,
    null,
    null,
    false,
    '[]'::jsonb,
    null,
    null),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000004',
    'gruzija-kazbegi',
    'Kazbegi i Svaneti',
    'Kavkaz',
    'Gruzija',
    '12 dana · Tbilisi – Mestia',
    '/images/trips/gruzija-kazbegi/cover.jpg',
    array['/images/trips/gruzija-kazbegi/gallery-1.jpg', '/images/trips/gruzija-kazbegi/gallery-2.jpg', '/images/trips/gruzija-kazbegi/gallery-3.jpg']::text[],
    'Kule Svanetije, crkva Gergeti ispod Kazbeka i vino iz kvevrija. Gruzija bez agencije, maršrutkom i pešice.',
    '## Gruzija od grada do glečera

Dvanaest dana od Tbilisija preko Gruzijskog vojnog puta do Kazbegija, pa noćnim vozom do Zugdidija i maršrutkom do Mestije u Svanetiji.

### Šta je u blueprintu
- **Prevoz**: maršrutke, noćni voz i deljeni taksiji, sa cenama u larima.
- **Treking**: Mestia → Ušguli u 4 dana, sa gostinskim kućama na svakoj etapi.
- **Vino**: tri porodične vinarije u Kahetiji koje primaju goste.
- **Novac i SIM**: šta platiti karticom, a za šta ti treba keš.',
    array['Ruta za 12 dana sa mapama', 'Treking Mestia–Ušguli (GPX)', 'Spisak gostinskih kuća', 'Fraze na gruzijskom i ruskom', 'Neobjavljeni snimci', 'Budžet tabela']::text[],
    210000,
    45000,
    5900,
    null,
    null,
    'EUR',
    '[{"icon":"altitude","value":"5.047 m","label":"Kazbek, najviši vrh na ruti"},{"icon":"distance","value":"860 km","label":"Ukupna kilometraža"},{"icon":"days","value":"12 dana","label":"Trajanje"},{"icon":"budget","value":"450 €","label":"Budžet samostalno"}]'::jsonb,
    null,
    4,
    true,
    null,
    null,
    null,
    false,
    '[]'::jsonb,
    null,
    null),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000005',
    'kirgistan-pamir',
    'Son-Kul i Pamir',
    'Tjen Šan',
    'Kirgistan',
    '14 dana · 3.016 m jezero',
    '/images/trips/kirgistan-pamir/cover.jpg',
    array['/images/trips/kirgistan-pamir/gallery-1.jpg', '/images/trips/kirgistan-pamir/gallery-2.jpg', '/images/trips/kirgistan-pamir/gallery-3.jpg']::text[],
    'Noći u jurti na jezeru Son-Kul, jahanje sa nomadima i Pamirski put. Najdivljija avantura koju smo snimili.',
    '## Zemlja nebeskih planina

Četrnaest dana od Biškeka preko Isik-Kula i Son-Kula do Oša i Pamirskog puta. Spavanje u jurtama, kumis za doručak i putevi bez signala.

### Šta je u blueprintu
- **Ruta**: 14 etapa sa preporukom za vozača ili samostalni najam 4x4.
- **Jurte**: kako rezervisati preko CBT mreže (Community Based Tourism).
- **Visina**: plan aklimatizacije za Son-Kul i Ala-Kul.
- **Oprema**: šta poneti, a šta iznajmiti u Karakolu.',
    array['Ruta za 14 dana sa mapama', 'Kontakti vozača i CBT kancelarija', 'Plan aklimatizacije', 'Lista opreme', 'Neobjavljeni snimci', 'Budžet tabela']::text[],
    320000,
    64000,
    7900,
    null,
    null,
    'EUR',
    '[{"icon":"altitude","value":"3.016 m","label":"Jezero Son-Kul"},{"icon":"temperature","value":"4 °C","label":"Noćna temperatura"},{"icon":"days","value":"14 dana","label":"Trajanje"},{"icon":"budget","value":"640 €","label":"Budžet samostalno"}]'::jsonb,
    null,
    5,
    true,
    null,
    null,
    null,
    false,
    '[]'::jsonb,
    null,
    null)
on conflict (slug) do update set
  title = excluded.title, region = excluded.region, country = excluded.country,
  date_label = excluded.date_label, cover_image = excluded.cover_image, gallery = excluded.gallery,
  summary = excluded.summary, description_md = excluded.description_md, includes = excluded.includes,
  agency_price_cents = excluded.agency_price_cents, diy_budget_cents = excluded.diy_budget_cents,
  price_cents = excluded.price_cents, sale_price_cents = excluded.sale_price_cents,
  sale_ends_at = excluded.sale_ends_at, stats = excluded.stats, youtube_url = excluded.youtube_url,
  sort_order = excluded.sort_order, published = excluded.published,
  preview_day = excluded.preview_day, maps_url = excluded.maps_url, pdf_path = excluded.pdf_path,
  materials_example = excluded.materials_example, facts = excluded.facts, coming_soon_md = excluded.coming_soon_md,
  trailer = excluded.trailer;

delete from public.trip_days where trip_id in ('7b1e9f3a-1c2d-4e5f-8a9b-000000000001', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', '7b1e9f3a-1c2d-4e5f-8a9b-000000000006');
delete from public.trip_places where trip_id in ('7b1e9f3a-1c2d-4e5f-8a9b-000000000001', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', '7b1e9f3a-1c2d-4e5f-8a9b-000000000006');
delete from public.trip_videos where trip_id in ('7b1e9f3a-1c2d-4e5f-8a9b-000000000001', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', '7b1e9f3a-1c2d-4e5f-8a9b-000000000006');
delete from public.trip_budget_items where trip_id in ('7b1e9f3a-1c2d-4e5f-8a9b-000000000001', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', '7b1e9f3a-1c2d-4e5f-8a9b-000000000006');
delete from public.trip_packing_items where trip_id in ('7b1e9f3a-1c2d-4e5f-8a9b-000000000001', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', '7b1e9f3a-1c2d-4e5f-8a9b-000000000006');
delete from public.trip_modules where trip_id in ('7b1e9f3a-1c2d-4e5f-8a9b-000000000001', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', '7b1e9f3a-1c2d-4e5f-8a9b-000000000006');
delete from public.trip_downloads where trip_id in ('7b1e9f3a-1c2d-4e5f-8a9b-000000000001', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', '7b1e9f3a-1c2d-4e5f-8a9b-000000000006');

-- rosa-khutor
insert into public.trip_days (id, trip_id, day_number, title, route_from, route_to, transport, description_md, cost_cents, cost_note, distance_km, duration_min, tips_md, image_url) values
  ('7b1e9f3a-da70-4001-8001-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 1, 'Dolazak u Soči i voz do planine', 'Aerodrom Soči (AER)', 'Estosadok', array['plane', 'train', 'walk']::text[], '**Primer sadržaja.** Sletanje u Adler oko podneva. Ne uzimaj taksi: sa aerodroma ide voz **„Lastočka"** direktno do stanice Roza Hutor (oko 50 minuta).

- Kartu kupi na automatu u holu stanice, plaća se karticom.
- Sedi na **desnu stranu** voza: put ide uz reku Mzimtu i kroz kanjon.
- Od stanice do smeštaja u Estosadoku ima 10 minuta pešice preko pešačkog mosta.

Uveče: prošetaj kejom do sela Rosa Khutor i kupi ski pas za sutra online (jeftinije nego na šalteru).', 1200, 'Voz + večera', 48, 80, '- Pasoš i kartica za voz neka budu u džepu jakne, ne u koferu.
- Na aerodromu podigni malo rubalja na bankomatu: na stanici ne primaju svi kartice.
- Voz zna da bude pun: ako nosiš skije, uđi na prva vrata vagona.', '/images/trips/rosa-khutor/dan-1.jpg'),
  ('7b1e9f3a-da70-4001-8002-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 2, 'Rosa Khutor: zagrevanje na plavim stazama', 'Estosadok', 'Rosa Plato (1.170 m)', array['walk', 'cable_car', 'ski']::text[], 'Prvi dan je za navikavanje. Gondola **Olimpija** vodi do Rosa Plato, gde su široke plave staze.

- Opremu iznajmi uveče pre, u radnji kod donje stanice: ujutru je red.
- Ručak na platou: stolovaja „Pjat''" ima supu i drugo jelo za oko 8 €.
- Poslednja vožnja nadole je u 16:30; ne čekaj zadnji minut.', 5800, null, null, 20, '- Prvi sat vozi samo plave staze, čak i ako inače voziš crvene: sneg je drugačiji nego kod nas.
- Krema za sunce i na oblačan dan; na snegu se izgori za sat vremena.
- Fotografiši tablu sa mapom staza na donjoj stanici gondole.', '/images/trips/rosa-khutor/dan-2.jpg'),
  ('7b1e9f3a-da70-4001-8003-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 3, 'Rosa Peak i crvene staze', 'Rosa Plato', 'Rosa Peak (2.320 m)', array['cable_car', 'ski']::text[], 'Penjanje do vrha **Rosa Peak**. Kad je vedro, vidi se Crno more.

- Krećemo prvom gondolom (8:30), pre gužve.
- Staza **„Nevidimka"** je najlepša crvena: duga, široka, uređena svako jutro.
- Snimak ovog dana je u video lekciji 2, od 06:10.', 5500, null, null, 45, '- Na vrhu je i do 10 stepeni hladnije nego u selu: ponesi kapu ispod kacige i rezervne rukavice.
- Ako je magla gore, ostani na platou; vrh ne beži, probaj sutra.
- Pij vodu: na visini se brže dehidrira.', '/images/trips/rosa-khutor/dan-3.jpg'),
  ('7b1e9f3a-da70-4001-8004-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 4, 'Gazprom Laura: šuma i noćno skijanje', 'Estosadok', 'Gazprom Laura', array['bus', 'cable_car', 'ski']::text[], 'Besplatan šatl autobus vozi iz Estosadoka do Laure na svakih 20 minuta.

- Laura ima staze kroz šumu: zaštićene od vetra, dobre kad je magla gore.
- Uveče je otvoreno noćno skijanje na jednoj stazi (do 22:00).
- Posle: bazen sa pogledom na Kavkaz u kompleksu Laura (ulaz oko 15 €).', 6200, null, 9, 35, '- Šatl kreće sa stanice kod pešačkog mosta; prvi polazak je u 8:00.
- Za noćno skijanje treba posebna karta, kupi je na kasi Laure posle 16h.
- **Kupaći** ponesi od kuće: na bazenu ga prodaju trostruko skuplje.', '/images/trips/rosa-khutor/dan-4.jpg'),
  ('7b1e9f3a-da70-4001-8005-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 5, 'Dan odmora: Krasnaja Poljana i Olimpijski park', 'Estosadok', 'Olimpijski park, Adler', array['train', 'walk']::text[], 'Noge traže pauzu. Vozom do mora i nazad za jedan dan.

- Olimpijski park: šetnja oko stadiona Fišt i ledenih dvorana, besplatno.
- Ručak na obali u Adleru: pržena barabulja i hačapuri.
- Nazad poslednjim vozom oko 21:00.', 2000, null, 45, 50, '- Kupi povratnu kartu odmah ujutru: poslednji vozovi se brzo pune.
- U Olimpijski park uđi sa strane mora, kraća je šetnja od stanice.
- Ponesi lakšu jaknu: dole na moru je i zimi oko 12 °C.', '/images/trips/rosa-khutor/dan-5.jpg'),
  ('7b1e9f3a-da70-4001-8006-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 6, 'Krasnaja Poljana (Gornaja karusel'')', 'Estosadok', 'Gornaja karusel'' (2.200 m)', array['bus', 'cable_car', 'ski']::text[], 'Treći ski centar: manje ljudi, strmije staze.

- Kombinovani pas važi i ovde (proveri na kasi da li je uključen).
- Najbolji sneg je na severnim stazama posle 11h.
- Ako se okrene vreme, gondole se zatvaraju: prati kanal centra na Telegramu.', 5500, null, 6, 25, '- Proveri na kasi da li tvoj pas važi i ovde pre nego što kreneš gore.
- Severne staze su ledene ujutru; kreni posle 11h kad sunce omekša sneg.
- Kanal centra na Telegramu javlja zatvaranje gondola, uključi obaveštenja.', '/images/trips/rosa-khutor/dan-6.jpg'),
  ('7b1e9f3a-da70-4001-8007-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 7, 'Freeride dan uz vodiča (opciono)', 'Rosa Khutor', 'Kanjon Psekhako', array['cable_car', 'ski']::text[], 'Za iskusne: pola dana van staza sa licenciranim vodičem i lavinskom opremom.

- Vodiča zakaži dan ranije u ski školi na Rosa Platou.
- Bez vodiča **ne idi** van obeleženih staza: lavinska opasnost je realna.
- Ako ne voziš van staza, ponovi omiljene staze sa dana 3.', 8500, 'Vodič podeljen na 4 osobe', null, 30, '- Bez lavinske opreme i vodiča **ne izlazi** van obeleženih staza.
- Dogovori cenu vodiča unapred i podeli je na grupu od 4.
- Pojedi nešto toplo pre polaska: freeride troši duplo više snage.', '/images/trips/rosa-khutor/dan-7.jpg'),
  ('7b1e9f3a-da70-4001-8008-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 8, 'Povratak kući', 'Estosadok', 'Aerodrom Soči (AER)', array['train', 'plane']::text[], 'Opremu vrati veče ranije. Jutarnja „Lastočka" stiže na aerodrom za 50 minuta.

- Kreni najmanje 3 sata pre leta: kontrola na ulazu u aerodrom ume da traje.
- Suveniri: čaj iz Krasnodarskog kraja i med sa planine, bolje cene u selu nego na aerodromu.', 400, null, 48, 80, '- Spakuj se veče ranije, a opremu vrati do 20h u radnji.
- Do aerodroma računaj 3 sata pre leta: kontrola na ulazu ume da potraje.
- Med i čaj kupi u selu, na aerodromu su duplo skuplji.', '/images/trips/rosa-khutor/dan-8.jpg');

insert into public.trip_places (id, trip_id, day_number, name, kind, lat, lng, google_maps_url, note, sort_order) values
  ('7b1e9f3a-91ac-4001-8001-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 1, 'Aerodrom Soči (AER)', 'transport', 43.44989, 39.95663, 'https://www.google.com/maps/search/?api=1&query=43.44989%2C39.95663', 'Voz Lastočka kreće iz terminala, oznaka Аэроэкспресс.', 0),
  ('7b1e9f3a-91ac-4001-8002-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 1, 'Železnička stanica Roza Hutor', 'transport', 43.66542, 40.28713, 'https://www.google.com/maps/search/?api=1&query=43.66542%2C40.28713', null, 1),
  ('7b1e9f3a-91ac-4001-8003-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 1, 'Apartmani u Estosadoku (primer)', 'sleep', 43.68693, 40.25221, 'https://www.google.com/maps/search/?api=1&query=43.68693%2C40.25221', 'Oko 16 € po osobi po noći u četvorokrevetnom apartmanu.', 2),
  ('7b1e9f3a-91ac-4001-8004-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 1, 'Kej u selu Rosa Khutor', 'sight', 43.66981, 40.29748, 'https://www.google.com/maps/search/?api=1&query=43.66981%2C40.29748', null, 3),
  ('7b1e9f3a-91ac-4001-8005-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 2, 'Gondola Olimpija (donja stanica)', 'transport', 43.66762, 40.29531, 'https://www.google.com/maps/search/?api=1&query=43.66762%2C40.29531', null, 4),
  ('7b1e9f3a-91ac-4001-8006-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 2, 'Rosa Plato', 'activity', 43.65113, 40.31602, 'https://www.google.com/maps/search/?api=1&query=43.65113%2C40.31602', null, 5),
  ('7b1e9f3a-91ac-4001-8007-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 2, 'Stolovaja na Rosa Platou', 'food', 43.65021, 40.31455, 'https://www.google.com/maps/search/?api=1&query=43.65021%2C40.31455', 'Supa + drugo jelo oko 8 €.', 6),
  ('7b1e9f3a-91ac-4001-8008-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 3, 'Rosa Peak', 'viewpoint', 43.61839, 40.28833, 'https://www.google.com/maps/search/?api=1&query=43.61839%2C40.28833', 'Najviša tačka: 2.320 m.', 7),
  ('7b1e9f3a-91ac-4001-8009-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 3, 'Staza Nevidimka', 'activity', 43.63402, 40.3012, 'https://www.google.com/maps/search/?api=1&query=43.63402%2C40.30120', null, 8),
  ('7b1e9f3a-91ac-4001-8010-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 4, 'Gazprom Laura', 'activity', 43.69012, 40.25803, 'https://www.google.com/maps/search/?api=1&query=43.69012%2C40.25803', null, 9),
  ('7b1e9f3a-91ac-4001-8011-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 4, 'Bazen sa pogledom (Laura)', 'activity', 43.69201, 40.26412, 'https://www.google.com/maps/search/?api=1&query=43.69201%2C40.26412', null, 10),
  ('7b1e9f3a-91ac-4001-8012-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 5, 'Olimpijski park', 'sight', 43.40553, 39.95512, 'https://www.google.com/maps/search/?api=1&query=43.40553%2C39.95512', null, 11),
  ('7b1e9f3a-91ac-4001-8013-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 5, 'Stadion Fišt', 'sight', 43.40235, 39.95607, 'https://www.google.com/maps/search/?api=1&query=43.40235%2C39.95607', null, 12),
  ('7b1e9f3a-91ac-4001-8014-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 6, 'Gornaja karusel''', 'activity', 43.68471, 40.21152, 'https://www.google.com/maps/search/?api=1&query=43.68471%2C40.21152', null, 13),
  ('7b1e9f3a-91ac-4001-8015-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 7, 'Kanjon Psekhako', 'nature', 43.6395, 40.338, 'https://www.google.com/maps/search/?api=1&query=43.63950%2C40.33800', 'Samo uz vodiča.', 14),
  ('7b1e9f3a-91ac-4001-8016-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', null, 'Radnja za iznajmljivanje opreme (primer)', 'shop', 43.6681, 40.2949, 'https://www.google.com/maps/search/?api=1&query=43.66810%2C40.29490', null, 15);

insert into public.trip_videos (id, trip_id, day_number, title, provider, video_id, duration_sec, chapters, poster_url, sort_order) values
  ('7b1e9f3a-71de-4001-8001-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 1, 'Kako stići od aerodroma do staza za 4 €', 'youtube', 'primer00001', 412, '[{"startSec":0,"title":"Uvod"},{"startSec":48,"title":"Automat za karte"},{"startSec":190,"title":"Voz Lastočka"},{"startSec":330,"title":"Do smeštaja pešice"}]'::jsonb, '/images/trips/rosa-khutor/video-1.jpg', 0),
  ('7b1e9f3a-71de-4001-8002-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 3, 'Rosa Peak: najlepše staze i gde ručati', 'youtube', 'primer00002', 845, '[{"startSec":0,"title":"Prva gondola"},{"startSec":370,"title":"Staza Nevidimka"},{"startSec":640,"title":"Ručak na vrhu"}]'::jsonb, '/images/trips/rosa-khutor/video-2.jpg', 1),
  ('7b1e9f3a-71de-4001-8003-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', null, 'Ski pas online: korak po korak', 'youtube', 'primer00003', 296, '[{"startSec":0,"title":"Sajt i nalog"},{"startSec":120,"title":"Koji pas uzeti"},{"startSec":230,"title":"Preuzimanje karte"}]'::jsonb, '/images/trips/rosa-khutor/video-3.jpg', 2);

insert into public.trip_budget_items (id, trip_id, day_number, category, label, amount_cents, note, sort_order) values
  ('7b1e9f3a-b0d6-4001-8001-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', null, 'transport', 'Let Beograd–Soči, povratna (rezervisano 2 meseca ranije)', 17000, 'Cena varira; prati akcije na sajtu prevoznika.', 0),
  ('7b1e9f3a-b0d6-4001-8002-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', null, 'transport', 'Voz Lastočka, aerodrom ↔ planina i do mora', 800, null, 1),
  ('7b1e9f3a-b0d6-4001-8003-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', null, 'accommodation', 'Apartman u Estosadoku, 7 noći (4 osobe)', 11200, '16 € po osobi po noći.', 2),
  ('7b1e9f3a-b0d6-4001-8004-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', null, 'tickets', 'Ski pas, 5 dana (kupljen online)', 14000, null, 3),
  ('7b1e9f3a-b0d6-4001-8005-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', null, 'gear', 'Iznajmljivanje skija i pancerica, 5 dana', 4000, null, 4),
  ('7b1e9f3a-b0d6-4001-8006-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', null, 'food', 'Hrana: stolovaje i supermarket, 8 dana', 5000, null, 5);

insert into public.trip_packing_items (id, trip_id, category, label, essential, note, sort_order) values
  ('7b1e9f3a-9ac4-4001-8001-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 'documents', 'Pasoš (važi još 6 meseci)', true, null, 0),
  ('7b1e9f3a-9ac4-4001-8002-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 'documents', 'Putno zdravstveno osiguranje sa pokrićem za skijanje', true, null, 1),
  ('7b1e9f3a-9ac4-4001-8003-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 'documents', 'Gotovina u rubljama za prve troškove', true, 'Strane kartice često ne rade; proveri pre puta.', 2),
  ('7b1e9f3a-9ac4-4001-8004-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 'clothes', 'Ski jakna i pantalone', true, null, 3),
  ('7b1e9f3a-9ac4-4001-8005-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 'clothes', 'Termo veš, 2 kompleta', true, null, 4),
  ('7b1e9f3a-9ac4-4001-8006-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 'clothes', 'Ski čarape, 3 para', false, null, 5),
  ('7b1e9f3a-9ac4-4001-8007-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 'gear', 'Ski naočare i kaciga', true, 'Kaciga se može iznajmiti.', 6),
  ('7b1e9f3a-9ac4-4001-8008-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 'gear', 'Rukavice + rezervne', false, null, 7),
  ('7b1e9f3a-9ac4-4001-8009-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 'tech', 'Punjač i adapter (tip C/F, kao kod nas)', false, null, 8),
  ('7b1e9f3a-9ac4-4001-8010-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 'tech', 'Power bank', false, 'Na −12 °C telefon brzo prazni bateriju.', 9),
  ('7b1e9f3a-9ac4-4001-8011-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 'health', 'Krema sa SPF 50 i balzam za usne', true, null, 10),
  ('7b1e9f3a-9ac4-4001-8012-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000001', 'health', 'Lekovi koje redovno piješ', true, null, 11);

-- stara-planina
insert into public.trip_days (id, trip_id, day_number, title, route_from, route_to, transport, description_md, cost_cents, cost_note, distance_km, duration_min, tips_md, image_url) values
  ('7b1e9f3a-da70-4002-8001-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 1, 'Beograd → Pirot → Dojkinci', 'Beograd', 'Dojkinci', array['car']::text[], '**Primer sadržaja.** Krećemo rano, autoputem do Pirota (oko 3 sata), pa uskim asfaltom uz Visočicu do Dojkinaca.

- U Pirotu stani na pijacu: **pirotski kačkavalj** i peglana kobasica za put.
- Od Pirota do Dojkinaca ima 35 km, ali vožnja traje sat vremena: krivine i stoka na putu.
- Smeštaj u etno kući; domaćini spremaju večeru ako javiš dan ranije.

Uveče: šetnja kroz selo, kamene kuće sa crvenim krovovima i potpuno tiho nebo.', 2800, 'Gorivo podeljeno na 2 + večera', 330, 300, '- Natoči gorivo u Pirotu: posle njega pumpe nema do Dojkinaca.
- Na uskom putu uz Visočicu vozi polako i trubni pred krivinom.
- Javi domaćinima vreme dolaska; signal se gubi pola sata pre sela.', '/images/trips/stara-planina/dan-1.jpg'),
  ('7b1e9f3a-da70-4002-8002-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 2, 'Vodopad Tupavica i Arbinje', 'Dojkinci', 'Vodopad Tupavica', array['walk']::text[], 'Najlakši od tri pešačka dana: makadamom i stazom kroz bukovu šumu do **Tupavice**.

- Kamen ispod vodopada je klizav (mahovina): obavezno patike sa dobrim đonom.
- Kupanje je moguće u julu i avgustu, voda je hladna.
- Na povratku skreni do vidikovca iznad Dojkinačke reke.', 1500, null, 14, 240, '- Patike sa dobrim đonom su obavezne: kamen kod vodopada je klizav.
- Ponesi užinu i vodu, usput nema prodavnice.
- Kreni pre 9h da bi bio sam kod vodopada.', '/images/trips/stara-planina/dan-2.jpg'),
  ('7b1e9f3a-da70-4002-8003-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 3, 'Uspon na Midžor (2.169 m)', 'Babin zub', 'Midžor', array['car', 'walk']::text[], 'Najviši vrh Srbije. Kolima do Babinog zuba, pa grebenom do Midžora i nazad.

- Krenuti najkasnije u 8h: popodne se često navuku oblaci i grmljavina.
- Staza je markirana, ali je na grebenu vetar jak: vetrovka obavezno.
- Vrh je na granici sa Bugarskom; ne prelazi na drugu stranu, ima graničnih patrola.
- Vode nema usput: ponesi bar 2 litra po osobi.', 2200, null, 18, 360, '- Pogledaj prognozu veče pre: ako je najavljena grmljavina, odloži uspon.
- Najmanje 2 litra vode po osobi i vetrovka, i kad je dole toplo.
- Ostani na markiranoj stazi, greben je granica sa Bugarskom.', '/images/trips/stara-planina/dan-3.jpg'),
  ('7b1e9f3a-da70-4002-8004-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 4, 'Vodopad Kopren i povratak', 'Dojkinci', 'Beograd', array['walk', 'car']::text[], 'Kratka jutarnja tura do **Koprena** (jedan od najviših vodopada u Srbiji), pa ručak i polazak kući.

- Do Koprena ide lakša staza od Ponora (oko 2 h u jednom pravcu).
- Ručak: jagnjetina ispod sača u Senokosu, poručiti dan ranije.
- Na povratku izbegni petak popodne na autoputu kod Niša.', 2500, null, 345, 480, '- Do Koprena kreni rano da bi stigao na ručak do 14h.
- Jagnjetinu u Senokosu poruči dan ranije, inače je nema.
- Za povratak izbegni petak popodne kod Niša; najbolje je krenuti do 16h.', '/images/trips/stara-planina/dan-4.jpg');

insert into public.trip_places (id, trip_id, day_number, name, kind, lat, lng, google_maps_url, note, sort_order) values
  ('7b1e9f3a-91ac-4002-8001-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 1, 'Pirotska pijaca', 'food', 43.15318, 22.58602, 'https://www.google.com/maps/search/?api=1&query=43.15318%2C22.58602', 'Kačkavalj i peglana kobasica.', 0),
  ('7b1e9f3a-91ac-4002-8002-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 1, 'Etno kuća u Dojkincima (primer)', 'sleep', 43.24961, 22.77412, 'https://www.google.com/maps/search/?api=1&query=43.24961%2C22.77412', 'Oko 15 € po osobi sa doručkom.', 1),
  ('7b1e9f3a-91ac-4002-8003-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 1, 'Selo Dojkinci', 'sight', 43.24815, 22.77155, 'https://www.google.com/maps/search/?api=1&query=43.24815%2C22.77155', null, 2),
  ('7b1e9f3a-91ac-4002-8004-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 2, 'Vodopad Tupavica', 'nature', 43.27341, 22.75403, 'https://www.google.com/maps/search/?api=1&query=43.27341%2C22.75403', null, 3),
  ('7b1e9f3a-91ac-4002-8005-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 2, 'Vidikovac iznad Dojkinačke reke', 'viewpoint', 43.26112, 22.7669, 'https://www.google.com/maps/search/?api=1&query=43.26112%2C22.76690', null, 4),
  ('7b1e9f3a-91ac-4002-8006-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 3, 'Babin zub', 'transport', 43.37301, 22.61598, 'https://www.google.com/maps/search/?api=1&query=43.37301%2C22.61598', 'Parking kod hotela, odavde počinje staza.', 5),
  ('7b1e9f3a-91ac-4002-8007-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 3, 'Midžor', 'viewpoint', 43.39628, 22.67768, 'https://www.google.com/maps/search/?api=1&query=43.39628%2C22.67768', '2.169 m, najviši vrh Srbije.', 6),
  ('7b1e9f3a-91ac-4002-8008-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 4, 'Vodopad Kopren', 'nature', 43.3315, 22.7902, 'https://www.google.com/maps/search/?api=1&query=43.33150%2C22.79020', null, 7),
  ('7b1e9f3a-91ac-4002-8009-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 4, 'Senokos', 'food', 43.20642, 22.74203, 'https://www.google.com/maps/search/?api=1&query=43.20642%2C22.74203', 'Jagnjetina ispod sača, poručiti dan ranije.', 8);

insert into public.trip_videos (id, trip_id, day_number, title, provider, video_id, duration_sec, chapters, poster_url, sort_order) values
  ('7b1e9f3a-71de-4002-8001-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 3, 'Midžor: ceo uspon za 9 minuta', 'youtube', 'primer00004', 548, '[{"startSec":0,"title":"Babin zub, parking"},{"startSec":150,"title":"Greben"},{"startSec":420,"title":"Vrh i pogled"}]'::jsonb, '/images/trips/stara-planina/video-1.jpg', 0),
  ('7b1e9f3a-71de-4002-8002-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', null, 'Tupavica i Kopren: kako do vodopada', 'youtube', 'primer00005', 377, '[{"startSec":0,"title":"Tupavica"},{"startSec":205,"title":"Kopren"}]'::jsonb, '/images/trips/stara-planina/video-2.jpg', 1);

insert into public.trip_budget_items (id, trip_id, day_number, category, label, amount_cents, note, sort_order) values
  ('7b1e9f3a-b0d6-4002-8001-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', null, 'transport', 'Gorivo Beograd–Dojkinci–Beograd (podeljeno na 2)', 2000, null, 0),
  ('7b1e9f3a-b0d6-4002-8002-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', null, 'accommodation', 'Etno kuća, 3 noći sa doručkom', 4500, '15 € po osobi po noći.', 1),
  ('7b1e9f3a-b0d6-4002-8003-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', null, 'food', 'Večere, ručak u Senokosu i namirnice', 2500, null, 2);

insert into public.trip_packing_items (id, trip_id, category, label, essential, note, sort_order) values
  ('7b1e9f3a-9ac4-4002-8001-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 'documents', 'Lična karta', true, 'Vrh je uz granicu; nosi dokument.', 0),
  ('7b1e9f3a-9ac4-4002-8002-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 'clothes', 'Planinarske cipele (razgažene)', true, null, 1),
  ('7b1e9f3a-9ac4-4002-8003-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 'clothes', 'Vetrovka i topli sloj, i leti', true, null, 2),
  ('7b1e9f3a-9ac4-4002-8004-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 'clothes', 'Kapa i rukavice za greben', false, null, 3),
  ('7b1e9f3a-9ac4-4002-8005-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 'gear', 'Ranac 20–30 l', true, null, 4),
  ('7b1e9f3a-9ac4-4002-8006-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 'gear', 'Boca/kesa za vodu, 2 l po osobi', true, null, 5),
  ('7b1e9f3a-9ac4-4002-8007-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 'gear', 'Štapovi za hodanje', false, null, 6),
  ('7b1e9f3a-9ac4-4002-8008-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 'tech', 'Offline mapa (preuzeta pre puta)', true, 'Signal je slab posle Pirota.', 7),
  ('7b1e9f3a-9ac4-4002-8009-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 'health', 'Krema za sunce i komarce', false, null, 8),
  ('7b1e9f3a-9ac4-4002-8010-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', 'health', 'Mala apoteka (flasteri za žuljeve)', true, null, 9);

-- offroad-bih
insert into public.trip_days (id, trip_id, day_number, title, route_from, route_to, transport, description_md, cost_cents, cost_note, distance_km, duration_min, tips_md, image_url) values
  ('7b1e9f3a-da70-4006-8001-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000006', 1, 'Sarajevo – Igman – Bjelašnica', 'Sarajevo', 'Bjelašnica', array['car']::text[], 'Start u Sarajevu, uspon preko Igmana, noćenje kod Kuće spasa.', 0, null, 52, null, null, '/images/trips/offroad-bih/dan-1.jpg'),
  ('7b1e9f3a-da70-4006-8002-000000000000', '7b1e9f3a-1c2d-4e5f-8a9b-000000000006', 2, 'Bjelašnica – Lukomir – Čuhovići – Blace', 'Bjelašnica', 'Blace', array['car']::text[], 'Vrh Bjelašnice, Edelweiss, Lukomir, Čuhovići i Blace.', 0, null, 87, null, null, '/images/trips/offroad-bih/dan-2.jpg');

insert into public.trip_modules (trip_id, module_key, number, label, title, description_md, group_key, video_provider, video_id, video_duration_sec, attachment_id, links, free_preview, day_number, sort_order, poster_url) values
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000006', '00_uvod', '00', 'Uvod', 'Dobrodošli', 'Ko smo, šta je ova tura i kako da koristite vodič.', 'prep', 'youtube', null, 49, null, '[]'::jsonb, true, null, 0, '/images/trips/offroad-bih/modul-00.jpg'),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000006', '01_osnovne_informacije', '01', 'Poglavlje 1', 'Osnovne informacije', 'Dužina, trajanje, težina, potrebno vozilo i najbolji period. Ispod videa: GPX cele rute.', 'prep', 'bunny', null, 180, null, '[{"kind":"gpx","title":"GPX cele rute","url":null}]'::jsonb, false, null, 1, '/images/trips/offroad-bih/modul-01.jpg'),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000006', '02_vozilo', '02', 'Poglavlje 2', 'Vozilo i mehanika', 'Šta vozilo mora da ima i šta da proverite pre polaska.', 'prep', 'bunny', null, 445, null, '[{"kind":"gear","title":"Preporučena oprema za vozilo","url":null}]'::jsonb, false, null, 2, '/images/trips/offroad-bih/modul-02.jpg'),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000006', '03_odeca_i_kamp_oprema', '03', 'Poglavlje 3', 'Odeća i oprema za kampovanje', 'Slojevi odeće, obuća, šator, vreća, lampa i drva.', 'prep', 'bunny', null, 517, 'checklista', '[{"kind":"gear","title":"Preporučena kamp oprema","url":null}]'::jsonb, false, null, 3, '/images/trips/offroad-bih/modul-03.jpg'),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000006', '04_kuhinja_hrana_voda', '04', 'Poglavlje 4', 'Kuhinja, hrana i voda', 'Minimalna kuhinja, gas, voda, snabdevanje i pravila za vatru.', 'prep', 'bunny', null, 297, null, '[]'::jsonb, false, null, 4, '/images/trips/offroad-bih/modul-04.jpg'),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000006', '05_bezbednost', '05', 'Poglavlje 5', 'Bezbednost na ruti', 'Lekovi i prva pomoć, higijena, komunikacija, offline mape, mine i divljina.', 'prep', 'bunny', null, 361, null, '[]'::jsonb, false, null, 5, '/images/trips/offroad-bih/modul-05.jpg'),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000006', '06_ruta_uvod', '06', 'Poglavlje 6', 'Ruta dan po dan', 'Kako su organizovani dani i GPX fajlovi za svaki dan.', 'route', 'bunny', null, 51, null, '[]'::jsonb, false, null, 6, '/images/trips/offroad-bih/modul-06.jpg'),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000006', '06_dan_1', '06.1', 'Dan 1', 'Sarajevo – Igman – Bjelašnica', '52 km · start u Sarajevu, uspon preko Igmana, noćenje kod Kuće spasa.', 'route', 'bunny', null, 162, 'dan-1', '[{"kind":"gpx","title":"GPX – Dan 1","url":null}]'::jsonb, false, 1, 7, '/images/trips/offroad-bih/dan-1.jpg'),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000006', '06_dan_2', '06.2', 'Dan 2', 'Bjelašnica – Lukomir – Čuhovići – Blace', '87 km · vrh Bjelašnice, Edelweiss, Lukomir, Čuhovići i Blace.', 'route', 'bunny', null, 390, 'dan-2', '[{"kind":"gpx","title":"GPX – Dan 2","url":null}]'::jsonb, false, 2, 8, '/images/trips/offroad-bih/dan-2.jpg');

insert into public.trip_downloads (trip_id, file_key, title, file_name, storage_path, size_bytes, sort_order) values
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000006', 'vodic', 'Kompletan vodič', 'Blueprint - Offroad BiH - kompletan vodic.pdf', 'offroad-bih/kompletan-vodic.pdf', null, 0),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000006', 'checklista', 'Checklista za pakovanje', 'Checklista za pakovanje.pdf', 'offroad-bih/checklista-za-pakovanje.pdf', null, 1),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000006', 'dan-1', 'Dan 1: Sarajevo – Igman – Bjelašnica', 'Dan 1 - Sarajevo - Igman - Bjelašnica.pdf', 'offroad-bih/dan-1.pdf', null, 2),
  ('7b1e9f3a-1c2d-4e5f-8a9b-000000000006', 'dan-2', 'Dan 2: Bjelašnica – Lukomir – Čuhovići – Blace', 'Dan 2 - Bjelašnica - Lukomir - Čuhovići - Blace.pdf', 'offroad-bih/dan-2.pdf', null, 3);

insert into public.discount_codes (code, percent_off, amount_off_cents, trip_id, starts_at, ends_at, max_redemptions, active, note) values
  ('PRVIH100', 20, null, null, null, '2027-03-01T00:00:00.000Z'::timestamptz, 100, true, 'Primer: prvih 100 kupaca, −20 % na sve.'),
  ('STARA10', 10, null, '7b1e9f3a-1c2d-4e5f-8a9b-000000000002', null, null, null, true, 'Primer: −10 % samo za Staru planinu.'),
  ('JESEN2026', null, 500, null, '2026-09-01T00:00:00.000Z'::timestamptz, '2026-11-30T22:59:59.000Z'::timestamptz, null, true, 'Primer: istekao kod (−5 €), za testiranje poruke.')
on conflict (code) do update set
  percent_off = excluded.percent_off, amount_off_cents = excluded.amount_off_cents, trip_id = excluded.trip_id,
  starts_at = excluded.starts_at, ends_at = excluded.ends_at, max_redemptions = excluded.max_redemptions,
  active = excluded.active, note = excluded.note;
