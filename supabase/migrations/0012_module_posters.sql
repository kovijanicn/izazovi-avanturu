-- Sličica modula (docs/api-contract.md, „Moduli", `TripModule.posterUrl`). Opciona.
-- Vrednost: lokalna putanja (`/images/trips/<slug>/modul-00.jpg`), putanja u privatnom bucket-u `materials`
-- ili `https://` URL. Kupcu se ne šalje sirova: server je potpisuje (1 h); besplatni modul je javan.
-- RLS se ne menja (kolona prati pravilo tabele: besplatni modul ili aktivan pristup). Javni spisak modula
-- (`trip_materials_outline`) je namerno ne vraća.

alter table public.trip_modules
  add column if not exists poster_url text check (poster_url is null or char_length(poster_url) <= 500);
