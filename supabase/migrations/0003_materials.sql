-- B3: materijali posle kupovine (dani, tačke, video, budžet, pakovanje).
-- Čitanje: samo uz aktivan access_grants, osim besplatnog dana (trips.preview_day) i njegovih tačaka.
-- Upis: samo server (service role, admin API).

alter table public.trips
  add column if not exists preview_day       integer check (preview_day is null or preview_day >= 1),
  add column if not exists maps_url          text,
  add column if not exists pdf_path          text,          -- putanja u privatnom bucket-u `materials`
  add column if not exists materials_example boolean not null default false;

-- Da li trenutni korisnik ima aktivan pristup putovanju. security definer: čita access_grants
-- bez obzira na RLS, ali samo za auth.uid().
create or replace function public.has_trip_access(p_trip_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.access_grants g
    where g.trip_id = p_trip_id and g.user_id = (select auth.uid()) and g.revoked_at is null
  );
$$;
revoke all on function public.has_trip_access(uuid) from public;
grant execute on function public.has_trip_access(uuid) to anon, authenticated;

-- Da li je dan besplatan uzorak objavljenog putovanja.
create or replace function public.is_preview_day(p_trip_id uuid, p_day integer) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.trips t
    where t.id = p_trip_id and t.published and t.preview_day is not null and t.preview_day = p_day
  );
$$;
revoke all on function public.is_preview_day(uuid, integer) from public;
grant execute on function public.is_preview_day(uuid, integer) to anon, authenticated;

-- ───────────────────────── trip_days ─────────────────────────
create table public.trip_days (
  id              uuid primary key default gen_random_uuid(),
  trip_id         uuid not null references public.trips (id) on delete cascade,
  day_number      integer not null check (day_number >= 1),
  title           text not null,
  route_from      text not null default '',
  route_to        text not null default '',
  transport       text[] not null default '{}',
  description_md  text not null default '',
  cost_cents      integer not null default 0 check (cost_cents >= 0),
  cost_note       text,
  distance_km     numeric(7, 1) check (distance_km is null or distance_km >= 0),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (trip_id, day_number)
);

-- ───────────────────────── trip_places ─────────────────────────
create table public.trip_places (
  id               uuid primary key default gen_random_uuid(),
  trip_id          uuid not null references public.trips (id) on delete cascade,
  day_number       integer check (day_number is null or day_number >= 1),
  name             text not null,
  kind             text not null check (kind in ('sleep', 'food', 'sight', 'nature', 'activity', 'transport', 'viewpoint', 'shop')),
  lat              double precision not null check (lat between -90 and 90),
  lng              double precision not null check (lng between -180 and 180),
  google_maps_url  text not null,
  note             text,
  sort_order       integer not null default 0
);
create index trip_places_trip_idx on public.trip_places (trip_id, day_number, sort_order);

-- ───────────────────────── trip_videos ─────────────────────────
create table public.trip_videos (
  id            uuid primary key default gen_random_uuid(),
  trip_id       uuid not null references public.trips (id) on delete cascade,
  day_number    integer check (day_number is null or day_number >= 1),
  title         text not null,
  provider      text not null check (provider in ('youtube', 'vimeo')),
  video_id      text not null,
  duration_sec  integer not null default 0 check (duration_sec >= 0),
  chapters      jsonb not null default '[]'::jsonb check (jsonb_typeof(chapters) = 'array'),
  sort_order    integer not null default 0
);
create index trip_videos_trip_idx on public.trip_videos (trip_id, sort_order);

-- ───────────────────────── trip_budget_items ─────────────────────────
create table public.trip_budget_items (
  id            uuid primary key default gen_random_uuid(),
  trip_id       uuid not null references public.trips (id) on delete cascade,
  day_number    integer check (day_number is null or day_number >= 1),
  category      text not null check (category in ('transport', 'accommodation', 'food', 'activities', 'tickets', 'gear', 'other')),
  label         text not null,
  amount_cents  integer not null check (amount_cents >= 0),
  note          text,
  sort_order    integer not null default 0
);
create index trip_budget_items_trip_idx on public.trip_budget_items (trip_id, sort_order);

-- ───────────────────────── trip_packing_items ─────────────────────────
create table public.trip_packing_items (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips (id) on delete cascade,
  category    text not null check (category in ('documents', 'clothes', 'gear', 'tech', 'health', 'other')),
  label       text not null,
  essential   boolean not null default false,
  note        text,
  sort_order  integer not null default 0
);
create index trip_packing_items_trip_idx on public.trip_packing_items (trip_id, sort_order);

create trigger trip_days_updated_at before update on public.trip_days
  for each row execute function public.set_updated_at();

-- ───────────────────────── RLS ─────────────────────────
alter table public.trip_days           enable row level security;
alter table public.trip_places         enable row level security;
alter table public.trip_videos         enable row level security;
alter table public.trip_budget_items   enable row level security;
alter table public.trip_packing_items  enable row level security;

create policy "trip_days: uzorak ili pristup" on public.trip_days
  for select to anon, authenticated
  using (public.is_preview_day(trip_id, day_number) or public.has_trip_access(trip_id));

create policy "trip_places: uzorak ili pristup" on public.trip_places
  for select to anon, authenticated
  using ((day_number is not null and public.is_preview_day(trip_id, day_number)) or public.has_trip_access(trip_id));

create policy "trip_videos: pristup" on public.trip_videos
  for select to authenticated using (public.has_trip_access(trip_id));
create policy "trip_budget_items: pristup" on public.trip_budget_items
  for select to authenticated using (public.has_trip_access(trip_id));
create policy "trip_packing_items: pristup" on public.trip_packing_items
  for select to authenticated using (public.has_trip_access(trip_id));

-- Brojevi za javni pregled („Šta dobijaš": X dana, Y tačaka, Z videa) bez otkrivanja sadržaja.
create or replace function public.trip_materials_counts(p_slug text)
returns table (days integer, places integer, videos integer, video_seconds integer, budget_items integer, packing_items integer,
               north double precision, south double precision, east double precision, west double precision)
language sql stable security definer set search_path = '' as $$
  select
    (select count(*)::int from public.trip_days d where d.trip_id = t.id),
    (select count(*)::int from public.trip_places p where p.trip_id = t.id),
    (select count(*)::int from public.trip_videos v where v.trip_id = t.id),
    (select coalesce(sum(v.duration_sec), 0)::int from public.trip_videos v where v.trip_id = t.id),
    (select count(*)::int from public.trip_budget_items b where b.trip_id = t.id),
    (select count(*)::int from public.trip_packing_items k where k.trip_id = t.id),
    (select max(p.lat) from public.trip_places p where p.trip_id = t.id),
    (select min(p.lat) from public.trip_places p where p.trip_id = t.id),
    (select max(p.lng) from public.trip_places p where p.trip_id = t.id),
    (select min(p.lng) from public.trip_places p where p.trip_id = t.id)
  from public.trips t
  where t.slug = p_slug and t.published;
$$;
revoke all on function public.trip_materials_counts(text) from public;
grant execute on function public.trip_materials_counts(text) to anon, authenticated;

-- PDF-ovi za offline: privatni bucket; server izdaje potpisane URL-ove (service role).
insert into storage.buckets (id, name, public)
values ('materials', 'materials', false)
on conflict (id) do nothing;
