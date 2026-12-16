-- Moduli blueprinta (poglavlja + dani), preuzimanja (PDF-ovi), ključne činjenice i „Uskoro".
-- Prvo putovanje sa modulima: offroad-bih. Stara putovanja nemaju module i rade kao do sada.
-- Vidi docs/api-contract.md, „Moduli (B11)".

-- ───────────────────────── trips: činjenice i „Uskoro" ─────────────────────────
alter table public.trips
  add column if not exists facts jsonb not null default '[]'::jsonb check (jsonb_typeof(facts) = 'array'),
  add column if not exists coming_soon_md text check (coming_soon_md is null or char_length(coming_soon_md) <= 4000);

-- ───────────────────────── trip_modules ─────────────────────────
create table if not exists public.trip_modules (
  id                  uuid primary key default gen_random_uuid(),
  trip_id             uuid not null references public.trips (id) on delete cascade,
  module_key          text not null check (module_key ~ '^[a-z0-9_]{1,40}$'),
  number              text not null check (char_length(number) <= 16),
  label               text not null check (char_length(label) <= 60),
  title               text not null check (char_length(title) <= 200),
  description_md      text not null default '' check (char_length(description_md) <= 20000),
  group_key           text not null check (group_key in ('prep', 'route')),
  video_provider      text check (video_provider is null or video_provider in ('youtube', 'vimeo', 'bunny')),
  video_id            text check (video_id is null or char_length(video_id) <= 120),
  video_duration_sec  integer check (video_duration_sec is null or video_duration_sec >= 0),
  attachment_id       text check (attachment_id is null or attachment_id ~ '^[a-z0-9-]{1,40}$'),
  -- [{ "kind": "gpx" | "gear" | "link", "title": "...", "url": "https://..." | null }]
  links               jsonb not null default '[]'::jsonb check (jsonb_typeof(links) = 'array'),
  free_preview        boolean not null default false,
  day_number          integer check (day_number is null or day_number >= 1),
  sort_order          integer not null default 0,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (trip_id, module_key)
);
create index if not exists trip_modules_trip_idx on public.trip_modules (trip_id, sort_order);

drop trigger if exists trip_modules_updated_at on public.trip_modules;
create trigger trip_modules_updated_at before update on public.trip_modules
  for each row execute function public.set_updated_at();

-- ───────────────────────── trip_downloads ─────────────────────────
-- Fajl je u privatnom bucket-u `materials` na `storage_path` (npr. `offroad-bih/kompletan-vodic.pdf`).
create table if not exists public.trip_downloads (
  id            uuid primary key default gen_random_uuid(),
  trip_id       uuid not null references public.trips (id) on delete cascade,
  file_key      text not null check (file_key ~ '^[a-z0-9-]{1,40}$'),
  title         text not null check (char_length(title) <= 200),
  file_name     text not null check (char_length(file_name) <= 200),
  storage_path  text not null check (storage_path ~ '^[a-z0-9-]{1,100}/[a-z0-9][a-z0-9._-]{0,150}\.pdf$'),
  size_bytes    bigint check (size_bytes is null or size_bytes >= 0),
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  unique (trip_id, file_key)
);
create index if not exists trip_downloads_trip_idx on public.trip_downloads (trip_id, sort_order);

-- ───────────────────────── RLS ─────────────────────────
alter table public.trip_modules   enable row level security;
alter table public.trip_downloads enable row level security;

drop policy if exists "trip_modules: besplatni ili pristup" on public.trip_modules;
create policy "trip_modules: besplatni ili pristup" on public.trip_modules
  for select to anon, authenticated
  using (free_preview or public.has_trip_access(trip_id));

drop policy if exists "trip_downloads: pristup" on public.trip_downloads;
create policy "trip_downloads: pristup" on public.trip_downloads
  for select to authenticated using (public.has_trip_access(trip_id));

-- Javni spisak modula i preuzimanja za prodajnu stranicu, BEZ sadržaja (opis, video id, linkovi, putanja fajla).
create or replace function public.trip_materials_outline(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'modules', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.module_key,
        'number', m.number,
        'label', m.label,
        'title', m.title,
        'group', m.group_key,
        'video', case when m.video_provider is null then null else jsonb_build_object(
          'provider', m.video_provider,
          'durationSec', coalesce(m.video_duration_sec, 0),
          'ready', m.video_id is not null) end,
        'attachmentId', m.attachment_id,
        'freePreview', m.free_preview,
        'dayNumber', m.day_number,
        'sortOrder', m.sort_order
      ) order by m.sort_order)
      from public.trip_modules m where m.trip_id = t.id), '[]'::jsonb),
    'downloads', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.file_key,
        'title', d.title,
        'fileName', d.file_name,
        'sizeBytes', d.size_bytes
      ) order by d.sort_order)
      from public.trip_downloads d where d.trip_id = t.id), '[]'::jsonb)
  )
  from public.trips t
  where t.slug = p_slug and t.published;
$$;
revoke all on function public.trip_materials_outline(text) from public;
grant execute on function public.trip_materials_outline(text) to anon, authenticated;

-- ───────────────────────── preuzimanja po fajlu ─────────────────────────
alter table public.download_tokens
  add column if not exists file_id text check (file_id is null or file_id ~ '^[a-z0-9-]{1,40}$');

alter table public.purchases
  add column if not exists file_downloads jsonb not null default '{}'::jsonb check (jsonb_typeof(file_downloads) = 'object');

-- Atomično +1 za jedan fajl (najviše p_max po fajlu); računa se i u pdf_downloads (pravilo za povraćaj).
-- Vraća novi broj preuzimanja tog fajla, ili 0 kad je limit dostignut.
create or replace function public.record_file_download(p_purchase uuid, p_file text, p_max integer) returns integer
language sql security definer set search_path = '' as $$
  with u as (
    update public.purchases
    set file_downloads = jsonb_set(file_downloads, array[p_file], to_jsonb(coalesce((file_downloads ->> p_file)::integer, 0) + 1)),
        pdf_downloads = pdf_downloads + 1,
        pdf_first_downloaded_at = coalesce(pdf_first_downloaded_at, now())
    where id = p_purchase and coalesce((file_downloads ->> p_file)::integer, 0) < p_max
    returning (file_downloads ->> p_file)::integer as n
  )
  select coalesce((select n from u), 0);
$$;
revoke execute on function public.record_file_download(uuid, text, integer) from public, anon, authenticated;

-- ───────────────────────── napredak: koraci modula ─────────────────────────
-- 0008 je dozvoljavao samo priprema/ruta/dan-N; sada i `modul-<id>` i `preuzimanja`.
alter table public.material_progress drop constraint if exists material_progress_completed_check;
alter table public.material_progress drop constraint if exists material_progress_last_step_check;
alter table public.material_progress
  add constraint material_progress_completed_check check (
    cardinality(completed) <= 64
    and array_to_string(completed, ',') ~ '^((priprema|ruta|preuzimanja|dan-[0-9]{1,2}|modul-[a-z0-9_]{1,40})(,(priprema|ruta|preuzimanja|dan-[0-9]{1,2}|modul-[a-z0-9_]{1,40}))*)?$'
  ),
  add constraint material_progress_last_step_check check (
    last_step is null or last_step ~ '^(priprema|ruta|preuzimanja|dan-[0-9]{1,2}|modul-[a-z0-9_]{1,40})$'
  );
