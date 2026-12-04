-- Izazovi avanturu: početna šema.
-- Tabele: trips (javni katalog), profiles, purchases, access_grants.
-- purchases i access_grants upisuje samo server (service role) iz webhook-a.

create extension if not exists pgcrypto;

-- ───────────────────────── trips ─────────────────────────
create table public.trips (
  id                  uuid primary key default gen_random_uuid(),
  slug                text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title               text not null,
  region              text not null,
  country             text not null,
  date_label          text not null,
  cover_image         text not null,
  gallery             text[] not null default '{}',
  summary             text not null,
  description_md      text not null default '',
  includes            text[] not null default '{}',
  agency_price_cents  integer not null check (agency_price_cents >= 0),
  diy_budget_cents    integer not null check (diy_budget_cents >= 0),
  price_cents         integer not null check (price_cents > 0),
  sale_price_cents    integer check (sale_price_cents is null or (sale_price_cents >= 0 and sale_price_cents < price_cents)),
  sale_ends_at        timestamptz,
  currency            text not null default 'EUR' check (currency = 'EUR'),
  stats               jsonb not null default '[]'::jsonb check (jsonb_typeof(stats) = 'array'),
  youtube_url         text,
  sort_order          integer not null default 0,
  published           boolean not null default false,
  -- Lemon Squeezy varijanta (proizvod) za ovaj blueprint; cena se prosleđuje kao custom_price.
  ls_variant_id       text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index trips_published_sort_idx on public.trips (sort_order) where published;

-- ───────────────────────── profiles ─────────────────────────
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text,
  created_at  timestamptz not null default now()
);

-- ───────────────────────── purchases ─────────────────────────
create table public.purchases (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users (id) on delete cascade,
  trip_id             uuid not null references public.trips (id) on delete restrict,
  status              text not null default 'pending' check (status in ('pending', 'paid', 'refunded')),
  provider            text not null check (provider in ('mock', 'lemonsqueezy')),
  provider_order_id   text not null unique,          -- idempotentnost webhook-a
  amount_cents        integer not null check (amount_cents >= 0),
  currency            text not null default 'EUR',
  paid_at             timestamptz,
  refunded_at         timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index purchases_user_idx on public.purchases (user_id, created_at desc);

-- ───────────────────────── access_grants ─────────────────────────
-- Ključ za buduću platformu sa materijalima: jedan red po (korisnik, putovanje).
create table public.access_grants (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  trip_id      uuid not null references public.trips (id) on delete restrict,
  purchase_id  uuid references public.purchases (id) on delete set null,
  granted_at   timestamptz not null default now(),
  revoked_at   timestamptz,
  unique (user_id, trip_id)
);

-- ───────────────────────── updated_at ─────────────────────────
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger trips_updated_at before update on public.trips
  for each row execute function public.set_updated_at();
create trigger purchases_updated_at before update on public.purchases
  for each row execute function public.set_updated_at();

-- ───────────────────────── profil za novog korisnika ─────────────────────────
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── RLS ─────────────────────────
alter table public.trips          enable row level security;
alter table public.profiles       enable row level security;
alter table public.purchases      enable row level security;
alter table public.access_grants  enable row level security;

-- Katalog: javno čitljiv samo objavljen sadržaj. Upis samo service role (zaobilazi RLS).
create policy "trips: javno čitanje objavljenih" on public.trips
  for select to anon, authenticated using (published = true);

-- Profil: korisnik čita i menja samo svoj.
create policy "profiles: čitanje svog" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: izmena svog" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Kupovine i pristupi: korisnik samo čita svoje. Nema insert/update/delete politika
-- za anon/authenticated, pa upisuje isključivo server (service role).
create policy "purchases: čitanje svojih" on public.purchases
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "access_grants: čitanje svojih" on public.access_grants
  for select to authenticated using ((select auth.uid()) = user_id);

-- Kolone koje klijent sme da menja u profilu.
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;
