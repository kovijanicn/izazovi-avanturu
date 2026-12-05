-- Materijali: trajanje i saveti po danu + napredak kupca kroz korake (docs/api-contract.md, „Napredak").

-- ───────────────────────── trip_days: trajanje i saveti ─────────────────────────
alter table public.trip_days
  add column if not exists duration_min integer check (duration_min is null or (duration_min >= 0 and duration_min <= 10000)),
  add column if not exists tips_md text check (tips_md is null or char_length(tips_md) <= 4000);

-- Admin zamena materijala sada čuva i nova polja (ostalo isto kao u 0004_admin.sql).
create or replace function public.admin_replace_materials(p_trip_id uuid, p_data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.trips where id = p_trip_id) then
    raise exception 'trip % not found', p_trip_id using errcode = 'P0002';
  end if;

  update public.trips set
    preview_day       = (p_data ->> 'preview_day')::integer,
    maps_url          = p_data ->> 'maps_url',
    pdf_path          = p_data ->> 'pdf_path',
    materials_example = coalesce((p_data ->> 'materials_example')::boolean, false)
  where id = p_trip_id;

  delete from public.trip_days          where trip_id = p_trip_id;
  delete from public.trip_places        where trip_id = p_trip_id;
  delete from public.trip_videos        where trip_id = p_trip_id;
  delete from public.trip_budget_items  where trip_id = p_trip_id;
  delete from public.trip_packing_items where trip_id = p_trip_id;

  insert into public.trip_days (trip_id, day_number, title, route_from, route_to, transport, description_md, cost_cents, cost_note, distance_km, duration_min, tips_md)
  select p_trip_id, d.day_number, d.title, d.route_from, d.route_to, d.transport, d.description_md, d.cost_cents, d.cost_note, d.distance_km, d.duration_min, d.tips_md
  from jsonb_to_recordset(coalesce(p_data -> 'days', '[]'::jsonb)) as d(
    day_number integer, title text, route_from text, route_to text, transport text[], description_md text,
    cost_cents integer, cost_note text, distance_km numeric, duration_min integer, tips_md text);

  insert into public.trip_places (trip_id, day_number, name, kind, lat, lng, google_maps_url, note, sort_order)
  select p_trip_id, p.day_number, p.name, p.kind, p.lat, p.lng, p.google_maps_url, p.note, p.sort_order
  from jsonb_to_recordset(coalesce(p_data -> 'places', '[]'::jsonb)) as p(
    day_number integer, name text, kind text, lat double precision, lng double precision, google_maps_url text, note text, sort_order integer);

  insert into public.trip_videos (trip_id, day_number, title, provider, video_id, duration_sec, chapters, sort_order)
  select p_trip_id, v.day_number, v.title, v.provider, v.video_id, v.duration_sec, coalesce(v.chapters, '[]'::jsonb), v.sort_order
  from jsonb_to_recordset(coalesce(p_data -> 'videos', '[]'::jsonb)) as v(
    day_number integer, title text, provider text, video_id text, duration_sec integer, chapters jsonb, sort_order integer);

  insert into public.trip_budget_items (trip_id, day_number, category, label, amount_cents, note, sort_order)
  select p_trip_id, b.day_number, b.category, b.label, b.amount_cents, b.note, b.sort_order
  from jsonb_to_recordset(coalesce(p_data -> 'budget', '[]'::jsonb)) as b(
    day_number integer, category text, label text, amount_cents integer, note text, sort_order integer);

  insert into public.trip_packing_items (trip_id, category, label, essential, note, sort_order)
  select p_trip_id, k.category, k.label, k.essential, k.note, k.sort_order
  from jsonb_to_recordset(coalesce(p_data -> 'packing', '[]'::jsonb)) as k(
    category text, label text, essential boolean, note text, sort_order integer);
end $$;

revoke all on function public.admin_replace_materials(uuid, jsonb) from public, anon, authenticated;

-- ───────────────────────── napredak kupca kroz korake ─────────────────────────
-- Jedan red po korisniku i putovanju. Upisuje server (service role) posle provere pristupa;
-- bez service role server radi sa sesijom korisnika, pa RLS dozvoljava samo sopstvene redove
-- i samo za putovanja sa aktivnim pristupom.
create table if not exists public.material_progress (
  user_id     uuid not null references auth.users (id) on delete cascade,
  trip_id     uuid not null references public.trips (id) on delete cascade,
  completed   text[] not null default '{}'
              check (cardinality(completed) <= 64
                     and array_to_string(completed, ',') ~ '^((priprema|ruta|dan-[0-9]{1,2})(,(priprema|ruta|dan-[0-9]{1,2}))*)?$'),
  last_step   text check (last_step is null or last_step ~ '^(priprema|ruta|dan-[0-9]{1,2})$'),
  updated_at  timestamptz not null default now(),
  primary key (user_id, trip_id)
);
alter table public.material_progress enable row level security;

create policy "material_progress: čitanje svog" on public.material_progress
  for select using (auth.uid() = user_id);

create policy "material_progress: upis svog uz pristup" on public.material_progress
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.access_grants g
      where g.user_id = auth.uid() and g.trip_id = material_progress.trip_id and g.revoked_at is null
    )
  );

create policy "material_progress: izmena svog uz pristup" on public.material_progress
  for update using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.access_grants g
      where g.user_id = auth.uid() and g.trip_id = material_progress.trip_id and g.revoked_at is null
    )
  );
