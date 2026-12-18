# Fotografije i najava putovanja

Pravi snimci se ne generišu: dolaze iz emisije (NAS / Mac Studio), pripreme se lokalno i uvezu skriptom.

## 1. Folder za uvoz
`media-inbox/<slug>/` (nije u git-u). Za Offroad BiH: `media-inbox/offroad-bih/`.

| Fajl u folderu | Ide u | Koristi se za |
|---|---|---|
| `cover.jpg` (uspravna, 3:4) | `public/images/trips/<slug>/cover.jpg` | kartica u vrtešci, hero, OG slika |
| `gallery-1.jpg` … `gallery-6.jpg` (ili folder `gallery/`) | `public/images/trips/<slug>/gallery-N.jpg` | galerija, sličice modula |
| `dan-1.jpg`, `dan-2.jpg` … | `public/images/trips/<slug>/dan-N.jpg` | slika dana u materijalima (`TripDay.imageUrl`, kupcu samo potpisana kroz `/api/assets`) |
| `video-1.jpg` … | `public/images/trips/<slug>/video-N.jpg` | sličica video lekcije (`TripVideo.posterUrl`) |
| `modul-00.jpg` … `modul-06.jpg` | `public/images/trips/<slug>/modul-NN.jpg` | sličica modula (`TripModule.posterUrl`; kupcu potpisana, besplatni modul javno). Moduli dana koriste `dan-N.jpg` |
| `trailer-loop-720.mp4` | `public/video/<slug>/` | tiha petlja u hero-u (bez zvuka) |
| `trailer-1080.mp4` | `public/video/<slug>/` | cela najava sa zvukom, 16:9 |
| `trailer-vertical-1080.mp4` | `public/video/<slug>/` | najava 9:16 za telefon (opciono) |
| `trailer-poster.jpg` | `public/video/<slug>/trailer-poster.jpg` | slika pre puštanja |

Slike: ekstenzija i veličina slova nisu bitni (jpg, png, webp, tif, heic). Skripta smanjuje najdužu stranu na 2400 px, pravi mozjpeg q82 i briše metapodatke (EXIF, GPS). Modul bez sličice koristi naslovnu sliku i galeriju.

## 2. Priprema videa (ffmpeg)
```sh
# cela najava, 1080p, H.264 + AAC, „faststart" da krene pre nego što se ceo fajl skine
ffmpeg -i najava.mov -vf "scale=-2:1080" -c:v libx264 -crf 23 -preset slow -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart trailer-1080.mp4
# petlja za hero: 720p, bez zvuka, mala. BEZ pretapanja iz/u crno i bez završnog natpisa, inače hero
# „trepne" kroz crno na svakom krugu (stranica već ima naslov). Offroad BiH: montaža 0,44–27,96 s
# (pretapanje traje 0,4 s na početku i 0,56 s na kraju, natpis kreće na ~28,6 s):
#   ffmpeg -ss 0.44 -to 27.96 -i trailer-loop-720.mp4 -an -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -movflags +faststart petlja.mp4
ffmpeg -ss 00:00:05 -t 8 -i najava.mov -vf "scale=-2:720" -an -c:v libx264 -crf 28 -preset slow -pix_fmt yuv420p -movflags +faststart trailer-loop-720.mp4
# vertikalna (iz posebne montaže 9:16, ili isečak sredine)
ffmpeg -i najava-9x16.mov -vf "scale=1080:-2" -c:v libx264 -crf 23 -preset slow -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart trailer-vertical-1080.mp4
# poster: kadar iz najave
ffmpeg -ss 00:00:03 -i trailer-1080.mp4 -frames:v 1 -q:v 2 trailer-poster.jpg
```
Ako je video ukupno > 25 MB, bolje ga je staviti na Bunny Stream (javni video); `trailer` tada dobija `https://` URL-ove (CSP `media-src` već dozvoljava `https:`).

## 3. Uvoz
```sh
node scripts/import-media.mjs                       # media-inbox/offroad-bih
node scripts/import-media.mjs putanja/do/foldera --slug offroad-bih
node scripts/import-media.mjs --dry-run             # samo pokaže šta bi uradio
```
Ispiše šta je uradio, šta je preskočeno (nepoznato ime) i koji očekivani fajlovi nedostaju.

## 4. Uključivanje na sajtu
1. Najava: u `src/lib/db/seed-data.ts` zameni `const OFFROAD_TRAILER: TripTrailer | null = null;` blokom iz komentara iznad (fajl kojeg nema → `null`). Sa Supabase-om: admin, polje `trailer` (ili `update trips set trailer = '{...}'::jsonb`).
2. Galerija sa više od 3 slike: u `seed-data.ts` putovanju postavi `gallery` na sve `gallery-N.jpg`.
3. Slike dana: u `src/lib/db/seed-materials.ts` danima dodaj `imageUrl: "/images/trips/<slug>/dan-N.jpg"`; modulima `posterUrl` (sa Supabase-om: migracija `0012_module_posters.sql`, kolona `trip_modules.poster_url`).
4. `node --experimental-strip-types supabase/generate-seed.mjs`, pa `npm test` i `npm run build`.

Napomena: `import-media.mjs` kopira video kakav jeste, pa ponovni uvoz vraća neisečenu petlju; iseci je ponovo (komanda gore).

Dok je `trailer` `null`, stranica putovanja ne prikazuje ni petlju ni dugme „Pogledaj najavu".
