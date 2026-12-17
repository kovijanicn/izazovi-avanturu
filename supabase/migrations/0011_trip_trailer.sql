-- Najava (promo video) putovanja za prodajnu stranicu (docs/api-contract.md, `Trip.trailer`).
-- Vrednost: null ili { "loopSrc": text|null, "fullSrc": text, "verticalSrc": text|null, "poster": text }.
-- Putanje su lokalne (`/video/<slug>/...`, `/images/...`) ili `https://`. Javno je kao i ostala polja `trips`
-- (RLS se ne menja: čitanje objavljenih putovanja).

alter table public.trips
  add column if not exists trailer jsonb
  check (
    trailer is null or (
      jsonb_typeof(trailer) = 'object'
      and jsonb_typeof(trailer -> 'fullSrc') = 'string'
      and jsonb_typeof(trailer -> 'poster') = 'string'
      and char_length(trailer::text) <= 2000
    )
  );
