-- B9: zaštita sadržaja (docs/zastita-sadrzaja.md).
-- Uređaji po nalogu, zaključavanja, dnevnik pristupa materijalima, tokeni za PDF i
-- praćenje korišćenja kupovine (pravilo za povraćaj). Upisuje samo server (service role).

-- ───────────────────────── uređaji (najviše 3 aktivna po nalogu) ─────────────────────────
create table public.user_devices (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  device_id     text not null check (char_length(device_id) between 8 and 64),
  name          text not null check (char_length(name) <= 80),
  user_agent    text check (user_agent is null or char_length(user_agent) <= 400),
  created_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now(),
  revoked_at    timestamptz,
  unique (user_id, device_id)
);
create index user_devices_active_idx on public.user_devices (user_id, last_seen_at desc) where revoked_at is null;
alter table public.user_devices enable row level security;
create policy "user_devices: čitanje svojih" on public.user_devices for select using (auth.uid() = user_id);

-- ───────────────────────── zaključavanja naloga ─────────────────────────
create table public.account_locks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  reason       text not null check (reason in ('rate', 'sharing', 'manual')),
  details      text,
  token_hash   text not null unique,           -- SHA-256 tokena iz mejla, nikad sam token
  flagged      boolean not null default false, -- deljenje naloga: oznaka u adminu
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null,
  unlocked_at  timestamptz
);
create index account_locks_user_idx on public.account_locks (user_id, created_at desc);
alter table public.account_locks enable row level security;

-- ───────────────────────── dnevnik pristupa materijalima ─────────────────────────
-- IP adresa samo kao HMAC (ip_hash), zemlja iz Vercel geo zaglavlja.
create table public.material_access_log (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  trip_id     uuid references public.trips (id) on delete cascade,
  kind        text not null check (kind in ('page', 'overview', 'day', 'video', 'pdf')),
  day_number  integer check (day_number is null or day_number >= 1),
  ip_hash     text not null,
  country     text check (country is null or country ~ '^[A-Z]{2}$'),
  user_agent  text,
  created_at  timestamptz not null default now()
);
create index material_access_log_user_idx on public.material_access_log (user_id, created_at desc);
alter table public.material_access_log enable row level security;

-- Čišćenje: zapisi stariji od 90 dana (pokreće se iz pg_cron ili ručno).
create or replace function public.prune_material_access_log() returns void
language sql security definer set search_path = '' as $$
  delete from public.material_access_log where created_at < now() - interval '90 days';
$$;

-- ───────────────────────── tokeni za preuzimanje PDF-a ─────────────────────────
create table public.download_tokens (
  id           uuid primary key,
  purchase_id  uuid not null references public.purchases (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  slug         text not null,
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null,
  used_at      timestamptz
);
create index download_tokens_purchase_idx on public.download_tokens (purchase_id);
alter table public.download_tokens enable row level security;

-- ───────────────────────── korišćenje kupovine (pravilo za povraćaj) ─────────────────────────
alter table public.purchases
  add column if not exists days_opened               integer[] not null default '{}',
  add column if not exists pdf_downloads             integer not null default 0 check (pdf_downloads >= 0),
  add column if not exists pdf_first_downloaded_at   timestamptz,
  add column if not exists refund_eligible_at_refund boolean;

-- Admin čita email kupca uz kupovinu (PostgREST embed purchases → profiles).
do $$ begin
  alter table public.purchases
    add constraint purchases_user_profile_fkey foreign key (user_id) references public.profiles (id) on delete cascade not valid;
exception when duplicate_object then null; end $$;

create or replace function public.record_day_opened(p_purchase uuid, p_day integer) returns void
language sql security definer set search_path = '' as $$
  update public.purchases
  set days_opened = array_append(days_opened, p_day)
  where id = p_purchase and not (p_day = any (days_opened));
$$;

-- Atomično +1 preuzimanje PDF-a; vraća novi broj ili 0 kad je dostignut p_max.
create or replace function public.record_pdf_download(p_purchase uuid, p_max integer) returns integer
language sql security definer set search_path = '' as $$
  with u as (
    update public.purchases
    set pdf_downloads = pdf_downloads + 1,
        pdf_first_downloaded_at = coalesce(pdf_first_downloaded_at, now())
    where id = p_purchase and pdf_downloads < p_max
    returning pdf_downloads
  )
  select coalesce((select pdf_downloads from u), 0);
$$;

revoke execute on function public.record_day_opened(uuid, integer) from public, anon, authenticated;
revoke execute on function public.record_pdf_download(uuid, integer) from public, anon, authenticated;
revoke execute on function public.prune_material_access_log() from public, anon, authenticated;

-- ───────────────────────── video: Bunny Stream ─────────────────────────
alter table public.trip_videos drop constraint if exists trip_videos_provider_check;
alter table public.trip_videos add constraint trip_videos_provider_check check (provider in ('youtube', 'vimeo', 'bunny'));
