# Supabase: migracije i seed

Šema baze živi u `migrations/` (redom po broju), a početni podaci u `seed.sql`.
Korak po korak za otvaranje naloga i ključeve: `docs/setup-nalozi.md`.

| Fajl | Šta radi |
|---|---|
| `0001_init.sql` | `trips`, `profiles`, `purchases`, `access_grants`, RLS, profil za novog korisnika |
| `0002_email_checkout.sql` | indeks `profiles.email` (kupovina samo sa emailom), email malim slovima |
| `0003_materials.sql` | materijali (`trip_days`, `trip_places`, `trip_videos`, `trip_budget_items`, `trip_packing_items`), kolone `trips.preview_day/maps_url/pdf_path/materials_example`, RLS (samo uz pristup, osim besplatnog dana), `trip_materials_counts()`, privatni Storage bucket `materials` |
| `0004_admin.sql` | `admin_replace_materials()` (atomična zamena materijala, samo service role) |
| `0005_discounts.sql` | `discount_codes`, `purchases.discount_code`, `redeem_discount_code()` |
| `0006`–`0008` | zaštita sadržaja, merch, napredak kupca |
| `0009_modules.sql` | moduli (`trip_modules`), preuzimanja (`trip_downloads`), `trips.facts/coming_soon_md`, preuzimanja po fajlu (`purchases.file_downloads`, `download_tokens.file_id`, `record_file_download()`), `trip_materials_outline()`, koraci modula u napretku |
| `0010_day_images.sql` | opcione slike dana (`trip_days.image_url`) i sličice videa (`trip_videos.poster_url`), `admin_replace_materials()` ih čuva |
| `0011_trip_trailer.sql` | najava putovanja (`trips.trailer jsonb`) |
| `0012_module_posters.sql` | opciona sličica modula (`trip_modules.poster_url`) |
| `seed.sql` | 6 putovanja, materijali za `rosa-khutor` i `stara-planina` (**primer sadržaja**) i `offroad-bih` (pravi moduli), 3 primer koda za popust |

## Pokretanje

### A) Bez instalacije (SQL Editor u Supabase-u)
1. Supabase → projekat → **SQL Editor** → **New query**.
2. Otvori `migrations/0001_init.sql`, kopiraj ceo sadržaj, nalepi, **Run**.
3. Ponovi za `0002`, `0003`, `0004`, `0005`, tačno tim redom.
4. Na kraju isto za `seed.sql` (može više puta: ažurira putovanja i zamenjuje primer materijale).

### B) Supabase CLI (programeri)
```bash
npx supabase login
npx supabase link --project-ref <ref-projekta>   # ref je deo URL-a: https://<ref>.supabase.co
npx supabase db push                              # primenjuje nove migracije
psql "$SUPABASE_DB_URL" -f supabase/seed.sql      # ili: SQL Editor kao gore
```
Lokalno (Docker): `npx supabase start` pa `npx supabase db reset` (migracije + `seed.sql`).

## Seed podaci
`seed.sql` se **generiše** iz TypeScript-a (isti podaci koje aplikacija koristi bez Supabase-a):
`src/lib/db/seed-data.ts` (putovanja), `seed-materials.ts` (materijali), `seed-discounts.ts` (kodovi).

```bash
node --experimental-strip-types supabase/generate-seed.mjs   # Node 22.6+
```
Test `src/lib/db/seed-sql.test.ts` pada ako `seed.sql` nije regenerisan posle izmene seed podataka.

### PDF-ovi za preuzimanje (bucket `materials`)
Seed upisuje samo spisak (`trip_downloads.storage_path`). Same fajlove postavi u privatni bucket `materials`
na istu putanju (npr. `offroad-bih/kompletan-vodic.pdf`); izvor su `content/materials/` u repozitorijumu.
Dok fajla nema u bucket-u, server čita lokalnu kopiju iz `content/materials/`.

Prave podatke (putovanja, materijale) posle prvog seed-a menjaj kroz admin (`/admin`, `/api/admin/**`), ne kroz `seed.sql`: ponovno pokretanje seed-a vraća primer materijale za ta dva putovanja.

## Bezbednost (RLS)
- `trips`: javno čitanje samo `published = true`.
- `purchases`, `access_grants`: korisnik čita samo svoje; upisuje samo server (service role) iz webhook-a.
- Materijali: čitanje samo uz aktivan `access_grants` (`has_trip_access()`), osim besplatnog dana (`trips.preview_day`) i njegovih tačaka.
- `discount_codes`: bez politika, samo server.
- Funkcije `admin_replace_materials` i `redeem_discount_code` može da pozove samo service role.

## Provera posle migracija
U SQL Editoru:
```sql
select slug, published, preview_day from trips order by sort_order;          -- 5 redova
select count(*) from trip_days;                                               -- 12 (8 + 4)
select * from trip_materials_counts('rosa-khutor');                           -- 8 dana, 16 tačaka, 3 videa
select code, percent_off, redemptions from discount_codes;                    -- PRVIH100, STARA10, JESEN2026
```
