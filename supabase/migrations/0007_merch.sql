-- Merch: izlog za partnersku firmu (docs/merch.md).
-- Partner proizvodi, pakuje, fiskalizuje i naplaćuje; mi primamo porudžbine. Novac za merch ne prolazi kroz nas.
-- Upisuje samo server (service role). Javno se čitaju samo aktivni proizvodi.
-- Porudžbine čitaju samo partner/admin (tabela merch_staff) i kupac preko potpisanog tokena (RPC merch_order_by_token).

-- ───────────────────────── uloge u konzoli ─────────────────────────
-- Aplikacija uloge čita iz PARTNER_EMAILS / ADMIN_EMAILS; ova tabela služi RLS-u za direktan pristup bazi.
create table public.merch_staff (
  email  text primary key check (email = lower(email) and char_length(email) <= 254),
  role   text not null check (role in ('partner', 'admin'))
);
alter table public.merch_staff enable row level security;

create or replace function public.is_merch_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.merch_staff s where s.email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

-- ───────────────────────── proizvodi ─────────────────────────
create table public.products (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  name         text not null check (char_length(name) between 1 and 120),
  description  text not null default '' check (char_length(description) <= 1000),
  details      text[] not null default '{}',
  price_cents  integer not null check (price_cents > 0),          -- para (1/100 RSD)
  currency     text not null default 'RSD' check (currency = 'RSD'),
  colors       jsonb not null default '[]'::jsonb,                -- [{ key, label, hex }]
  sizes        text[] not null default '{}',
  active       boolean not null default true,
  is_example   boolean not null default false,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index products_active_idx on public.products (sort_order) where active;

create table public.product_variants (
  id             uuid primary key default gen_random_uuid(),
  product_id     uuid not null references public.products (id) on delete cascade,
  sku            text not null unique check (char_length(sku) between 1 and 80),
  color          text check (color is null or char_length(color) <= 40),
  size           text check (size is null or char_length(size) <= 20),
  stock          integer check (stock is null or stock >= 0),
  made_to_order  boolean not null default false,
  price_cents    integer check (price_cents is null or price_cents > 0),
  active         boolean not null default true,
  sort_order     integer not null default 0,
  check (made_to_order or stock is not null),
  unique (product_id, color, size)
);
create index product_variants_product_idx on public.product_variants (product_id);

create table public.product_images (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  url         text not null check (url ~ '^(https://|/images/)' and char_length(url) <= 2000),
  alt         text not null default '' check (char_length(alt) <= 200),
  color       text,
  sort_order  integer not null default 0
);
create index product_images_product_idx on public.product_images (product_id, sort_order);

create table public.size_charts (
  product_id  uuid primary key references public.products (id) on delete cascade,
  columns     text[] not null,                      -- npr. {Širina,Dužina,Rukav}, sve u cm
  rows        jsonb not null,                       -- [{ size, values: number[] }]
  note        text check (note is null or char_length(note) <= 300)
);

alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.size_charts enable row level security;

create policy "products: javno aktivni" on public.products for select using (active or public.is_merch_staff());
create policy "product_variants: javno uz aktivan proizvod" on public.product_variants for select using (
  exists (select 1 from public.products p where p.id = product_id and (p.active or public.is_merch_staff())));
create policy "product_images: javno uz aktivan proizvod" on public.product_images for select using (
  exists (select 1 from public.products p where p.id = product_id and (p.active or public.is_merch_staff())));
create policy "size_charts: javno uz aktivan proizvod" on public.size_charts for select using (
  exists (select 1 from public.products p where p.id = product_id and (p.active or public.is_merch_staff())));

-- ───────────────────────── podešavanja partnera (jedan red) ─────────────────────────
-- Sadrži tajne (Telegram token, webhook tajna): bez javnog čitanja. Javni deo vraća merch_partner_public().
create table public.partner_settings (
  id                  smallint primary key default 1 check (id = 1),
  company             jsonb not null,               -- { name, pib, mb, address, email, phone }
  payment_methods     text[] not null default '{cod}' check (payment_methods <@ array['cod', 'partner_link', 'bank_ips']::text[] and cardinality(payment_methods) >= 1),
  bank                jsonb,                        -- { recipient, account, bankName }
  delivery            jsonb not null,               -- { priceCents, freeOverCents, daysMin, daysMax, courier }
  production          jsonb not null,               -- { daysMin, daysMax }
  returns_summary     text not null,
  terms_text          text not null,
  notify_email        text,
  telegram_chat_id    text,
  telegram_bot_token  text,
  webhook_url         text check (webhook_url is null or webhook_url ~ '^https://'),
  webhook_secret      text,
  is_example          boolean not null default false,
  updated_at          timestamptz not null default now()
);
alter table public.partner_settings enable row level security;
create policy "partner_settings: konzola" on public.partner_settings for select using (public.is_merch_staff());

create or replace function public.merch_partner_public() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'company', s.company,
    'paymentMethods', to_jsonb(s.payment_methods),
    'bank', case when 'bank_ips' = any (s.payment_methods) then s.bank else null end,
    'delivery', s.delivery,
    'production', s.production,
    'returnsSummary', s.returns_summary,
    'termsText', s.terms_text,
    'isExample', s.is_example)
  from public.partner_settings s where s.id = 1;
$$;
grant execute on function public.merch_partner_public() to anon, authenticated;

-- ───────────────────────── porudžbine ─────────────────────────
create sequence public.merch_order_number_seq start 1001;

create table public.merch_orders (
  id                 uuid primary key,
  number             text not null unique default ('M-' || nextval('public.merch_order_number_seq')),
  status             text not null default 'new' check (status in
                       ('new', 'confirmed', 'awaiting_payment', 'in_production', 'shipped', 'delivered', 'cancelled', 'returned')),
  customer_name      text not null check (char_length(customer_name) between 3 and 120),
  phone              text not null check (char_length(phone) <= 30),
  email              text check (email is null or char_length(email) <= 254),
  address            text not null check (char_length(address) <= 200),
  city               text not null check (char_length(city) <= 80),
  postal_code        text not null check (postal_code ~ '^\d{5}$'),
  note               text check (note is null or char_length(note) <= 500),
  subtotal_cents     integer not null check (subtotal_cents >= 0),
  delivery_cents     integer not null check (delivery_cents >= 0),
  total_cents        integer not null check (total_cents = subtotal_cents + delivery_cents),
  currency           text not null default 'RSD' check (currency = 'RSD'),
  payment_method     text not null check (payment_method in ('cod', 'partner_link', 'bank_ips')),
  payment_link       text check (payment_link is null or payment_link ~ '^https://'),
  tracking_number    text check (tracking_number is null or char_length(tracking_number) <= 80),
  courier            text check (courier is null or char_length(courier) <= 80),
  status_token_hash  text not null,                -- SHA-256 tokena za stranicu statusa, nikad sam token
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (status <> 'shipped' or tracking_number is not null)
);
create index merch_orders_status_idx on public.merch_orders (status, created_at desc);
create index merch_orders_updated_idx on public.merch_orders (updated_at);

create table public.merch_order_items (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references public.merch_orders (id) on delete cascade,
  product_id        uuid references public.products (id) on delete set null,
  variant_id        uuid references public.product_variants (id) on delete set null,
  product_name      text not null,
  sku               text not null,
  color_label       text,
  size              text,
  image_url         text,
  unit_price_cents  integer not null check (unit_price_cents >= 0),
  quantity          integer not null check (quantity between 1 and 10),
  line_total_cents  integer not null check (line_total_cents = unit_price_cents * quantity),
  made_to_order     boolean not null default false,
  sort_order        integer not null default 0
);
create index merch_order_items_order_idx on public.merch_order_items (order_id);
create index merch_order_items_product_idx on public.merch_order_items (product_id);

create table public.merch_order_events (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.merch_orders (id) on delete cascade,
  status      text not null,
  note        text check (note is null or char_length(note) <= 500),
  actor       text not null check (actor in ('buyer', 'partner', 'admin', 'api', 'system')),
  created_at  timestamptz not null default now()
);
create index merch_order_events_order_idx on public.merch_order_events (order_id, created_at);

alter table public.merch_orders enable row level security;
alter table public.merch_order_items enable row level security;
alter table public.merch_order_events enable row level security;
create policy "merch_orders: konzola" on public.merch_orders for select using (public.is_merch_staff());
create policy "merch_order_items: konzola" on public.merch_order_items for select using (public.is_merch_staff());
create policy "merch_order_events: konzola" on public.merch_order_events for select using (public.is_merch_staff());

-- Kupac bez naloga: porudžbina uz token iz mejla (server proverava HMAC; ovde se poredi SHA-256).
create or replace function public.merch_order_by_token(p_id uuid, p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'order', to_jsonb(o) - 'status_token_hash' - 'note',
    'items', (select coalesce(jsonb_agg(to_jsonb(i) order by i.sort_order), '[]'::jsonb) from public.merch_order_items i where i.order_id = o.id),
    'timeline', (select coalesce(jsonb_agg(jsonb_build_object('status', e.status, 'at', e.created_at) order by e.created_at), '[]'::jsonb)
                 from public.merch_order_events e where e.order_id = o.id))
  from public.merch_orders o
  where o.id = p_id and o.status_token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
$$;
grant execute on function public.merch_order_by_token(uuid, text) to anon, authenticated;

-- Atomična porudžbina: zaključava varijante, proverava i umanjuje zalihe, upisuje porudžbinu, stavke i prvi događaj.
-- Greška `out_of_stock:<variant_id>` → aplikacija vraća 409 cart_changed sa novim obračunom.
create or replace function public.merch_create_order(p_order jsonb, p_items jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_item   jsonb;
  v_stock  integer;
  v_mto    boolean;
  v_number text;
  v_id     uuid := (p_order ->> 'id')::uuid;
begin
  for v_item in select value from jsonb_array_elements(p_items) loop
    select v.stock, v.made_to_order into v_stock, v_mto
    from public.product_variants v
    join public.products p on p.id = v.product_id
    where v.id = (v_item ->> 'variant_id')::uuid and v.active and p.active
    for update of v;
    if not found then
      raise exception 'out_of_stock:%', v_item ->> 'variant_id';
    end if;
    if not v_mto then
      if v_stock < (v_item ->> 'quantity')::integer then
        raise exception 'out_of_stock:%', v_item ->> 'variant_id';
      end if;
      update public.product_variants set stock = stock - (v_item ->> 'quantity')::integer
      where id = (v_item ->> 'variant_id')::uuid;
    end if;
  end loop;

  insert into public.merch_orders (id, customer_name, phone, email, address, city, postal_code, note,
    subtotal_cents, delivery_cents, total_cents, currency, payment_method, status_token_hash, created_at, updated_at)
  values (v_id, p_order ->> 'customer_name', p_order ->> 'phone', p_order ->> 'email', p_order ->> 'address',
    p_order ->> 'city', p_order ->> 'postal_code', p_order ->> 'note',
    (p_order ->> 'subtotal_cents')::integer, (p_order ->> 'delivery_cents')::integer, (p_order ->> 'total_cents')::integer,
    coalesce(p_order ->> 'currency', 'RSD'), p_order ->> 'payment_method', p_order ->> 'status_token_hash',
    coalesce((p_order ->> 'created_at')::timestamptz, now()), coalesce((p_order ->> 'created_at')::timestamptz, now()))
  returning number into v_number;

  insert into public.merch_order_items (id, order_id, product_id, variant_id, product_name, sku, color_label, size, image_url,
    unit_price_cents, quantity, line_total_cents, made_to_order, sort_order)
  select i.id, v_id, i.product_id, i.variant_id, i.product_name, i.sku, i.color_label, i.size, i.image_url,
    i.unit_price_cents, i.quantity, i.line_total_cents, i.made_to_order, i.sort_order
  from jsonb_to_recordset(p_items) as i(id uuid, product_id uuid, variant_id uuid, product_name text, sku text, color_label text,
    size text, image_url text, unit_price_cents integer, quantity integer, line_total_cents integer, made_to_order boolean, sort_order integer);

  insert into public.merch_order_events (order_id, status, actor, created_at)
  values (v_id, 'new', 'buyer', coalesce((p_order ->> 'created_at')::timestamptz, now()));
  return v_number;
end $$;

-- Otkazivanje vraća zalihe (samo varijante sa zalihama).
create or replace function public.merch_restock(p_order_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.product_variants v set stock = v.stock + i.quantity
  from public.merch_order_items i
  where i.order_id = p_order_id and i.variant_id = v.id and not v.made_to_order and not i.made_to_order and v.stock is not null;
$$;

revoke all on function public.merch_create_order(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.merch_restock(uuid) from public, anon, authenticated;

-- ───────────────────────── partner API ─────────────────────────
create table public.partner_api_keys (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 1 and 60),
  prefix        text not null check (char_length(prefix) = 12),
  key_hash      text not null unique,             -- SHA-256 ključa; ceo ključ se prikazuje samo jednom
  created_at    timestamptz not null default now(),
  last_used_at  timestamptz,
  revoked_at    timestamptz
);
alter table public.partner_api_keys enable row level security;

create table public.partner_api_log (
  id          bigint generated always as identity primary key,
  key_id      uuid references public.partner_api_keys (id) on delete set null,
  key_prefix  text,
  method      text not null,
  path        text not null check (char_length(path) <= 300),
  status      integer not null,
  ip_hash     text not null,                      -- HMAC IP adrese, bez sirove IP
  created_at  timestamptz not null default now()
);
create index partner_api_log_created_idx on public.partner_api_log (created_at desc);
alter table public.partner_api_log enable row level security;
create policy "partner_api_log: konzola" on public.partner_api_log for select using (public.is_merch_staff());

-- Čišćenje dnevnika starijeg od 90 dana (pg_cron ili ručno).
create or replace function public.prune_partner_api_log() returns void
language sql security definer set search_path = '' as $$
  delete from public.partner_api_log where created_at < now() - interval '90 days';
$$;
