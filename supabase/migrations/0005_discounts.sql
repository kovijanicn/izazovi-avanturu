-- B6: kodovi za popust. Čita i upisuje samo server (service role); RLS bez politika.
create table public.discount_codes (
  code              text primary key check (code = upper(code) and code ~ '^[A-Z0-9_-]{2,40}$'),
  percent_off       integer check (percent_off is null or percent_off between 1 and 100),
  amount_off_cents  integer check (amount_off_cents is null or amount_off_cents > 0),
  trip_id           uuid references public.trips (id) on delete cascade,
  starts_at         timestamptz,
  ends_at           timestamptz,
  max_redemptions   integer check (max_redemptions is null or max_redemptions > 0),
  redemptions       integer not null default 0 check (redemptions >= 0),
  active            boolean not null default true,
  note              text,
  created_at        timestamptz not null default now(),
  check ((percent_off is null) <> (amount_off_cents is null))
);
alter table public.discount_codes enable row level security;

alter table public.purchases add column if not exists discount_code text;

-- Atomično povećanje broja korišćenja (posle uplate). Vraća false ako je kod potrošen.
create or replace function public.redeem_discount_code(p_code text) returns boolean
language sql security definer set search_path = '' as $$
  with u as (
    update public.discount_codes
    set redemptions = redemptions + 1
    where code = upper(p_code) and (max_redemptions is null or redemptions < max_redemptions)
    returning 1
  )
  select exists (select 1 from u);
$$;
revoke all on function public.redeem_discount_code(text) from public, anon, authenticated;
