-- Seed podaci (generisano iz src/lib/db/seed-data.ts; drži ih usklađenim).
-- Pokretanje: supabase db reset (lokalno) ili psql -f supabase/seed.sql.

insert into public.trips (
  id, slug, title, region, country, date_label, cover_image, gallery,
  summary, description_md, includes, agency_price_cents, diy_budget_cents, price_cents,
  sale_price_cents, sale_ends_at, currency, stats, youtube_url, sort_order, published
) values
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
    '2027-01-03T23:59:59.000Z'::timestamptz,
    'EUR',
    '[{"icon":"altitude","value":"2.320 m","label":"Najviša tačka"},{"icon":"temperature","value":"−12 °C","label":"Prosečna temperatura"},{"icon":"snow","value":"77 km","label":"Ukupna dužina staza"},{"icon":"budget","value":"520 €","label":"Budžet samostalno"}]'::jsonb,
    null,
    1,
    true),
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
    true),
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
    true),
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
    true),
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
    true)
on conflict (slug) do update set
  title = excluded.title, region = excluded.region, country = excluded.country,
  date_label = excluded.date_label, cover_image = excluded.cover_image, gallery = excluded.gallery,
  summary = excluded.summary, description_md = excluded.description_md, includes = excluded.includes,
  agency_price_cents = excluded.agency_price_cents, diy_budget_cents = excluded.diy_budget_cents,
  price_cents = excluded.price_cents, sale_price_cents = excluded.sale_price_cents,
  sale_ends_at = excluded.sale_ends_at, stats = excluded.stats, youtube_url = excluded.youtube_url,
  sort_order = excluded.sort_order, published = excluded.published;
