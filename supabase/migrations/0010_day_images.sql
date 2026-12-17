-- Slike dana i sličice videa (docs/api-contract.md, „Materijali"). Obe kolone su opcione.
-- Vrednost: lokalna putanja (`/images/trips/<slug>/dan-1.jpg`), putanja u privatnom bucket-u `materials`
-- (`rosa-khutor/dan-1.jpg`) ili `https://` URL. Kupcu se ne šalje sirova: server je potpisuje (1 h).
-- RLS se ne menja: kolone prate pravila svojih tabela (čitanje uz aktivan pristup, osim besplatnog dana).

alter table public.trip_days
  add column if not exists image_url text check (image_url is null or char_length(image_url) <= 500);

alter table public.trip_videos
  add column if not exists poster_url text check (poster_url is null or char_length(poster_url) <= 500);

-- Admin zamena materijala sada čuva i slike (ostalo isto kao u 0008_materials_progress.sql).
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

  insert into public.trip_days (trip_id, day_number, title, route_from, route_to, transport, description_md, cost_cents, cost_note, distance_km, duration_min, tips_md, image_url)
  select p_trip_id, d.day_number, d.title, d.route_from, d.route_to, d.transport, d.description_md, d.cost_cents, d.cost_note, d.distance_km, d.duration_min, d.tips_md, d.image_url
  from jsonb_to_recordset(coalesce(p_data -> 'days', '[]'::jsonb)) as d(
    day_number integer, title text, route_from text, route_to text, transport text[], description_md text,
    cost_cents integer, cost_note text, distance_km numeric, duration_min integer, tips_md text, image_url text);

  insert into public.trip_places (trip_id, day_number, name, kind, lat, lng, google_maps_url, note, sort_order)
  select p_trip_id, p.day_number, p.name, p.kind, p.lat, p.lng, p.google_maps_url, p.note, p.sort_order
  from jsonb_to_recordset(coalesce(p_data -> 'places', '[]'::jsonb)) as p(
    day_number integer, name text, kind text, lat double precision, lng double precision, google_maps_url text, note text, sort_order integer);

  insert into public.trip_videos (trip_id, day_number, title, provider, video_id, duration_sec, chapters, poster_url, sort_order)
  select p_trip_id, v.day_number, v.title, v.provider, v.video_id, v.duration_sec, coalesce(v.chapters, '[]'::jsonb), v.poster_url, v.sort_order
  from jsonb_to_recordset(coalesce(p_data -> 'videos', '[]'::jsonb)) as v(
    day_number integer, title text, provider text, video_id text, duration_sec integer, chapters jsonb, poster_url text, sort_order integer);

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
