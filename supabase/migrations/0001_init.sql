-- Qbite — inicial schema (Supabase / Postgres)
-- Ejecutar con: supabase db push (o supabase migration up)
-- Todo con RLS activo. Owner/admin gestionan; público solo lee catálogo publicado.

create extension if not exists "pgcrypto";

-- Las funciones SQL de este archivo se validan contra tablas que se crean más abajo.
set check_function_bodies = false;

-- ============================================================
-- ENUMS
-- ============================================================
create type public.plan_type as enum ('free', 'normal', 'premium');
create type public.order_status as enum ('pending', 'paid', 'preparing', 'ready', 'cancelled');
create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded');
create type public.coupon_type as enum ('percentage', 'fixed');
create type public.staff_role as enum ('manager', 'staff');

-- ============================================================
-- HELPERS
-- ============================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_admin = true
  );
$$;

create or replace function public.is_business_owner(b_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.businesses b
    where b.id = b_id and b.owner_id = auth.uid()
  );
$$;

-- ============================================================
-- PROFILES
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- ============================================================
-- BUSINESSES
-- ============================================================
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  slug text not null unique,
  logo_url text,
  theme text not null default 'clasico',
  brand_color text,
  custom_domain text,
  timezone text not null default 'America/Havana',
  primary_currency text not null default 'USD',
  secondary_enabled boolean not null default false,
  secondary_currency text not null default 'CUP',
  exchange_rate numeric(12,2) not null default 1,
  whatsapp text,
  phone text,
  address text,
  map_url text,
  welcome_message text,
  delivery_zone text,
  delivery_cost numeric(10,2) not null default 0,
  delivery_time text,
  delivery_min numeric(10,2) not null default 0,
  hours_enabled boolean not null default false,
  open_time time not null default '08:00',
  close_time time not null default '20:00',
  plan public.plan_type not null default 'free',
  plan_billing text not null default 'monthly' check (plan_billing in ('monthly', 'annual', 'once')),
  plan_expires_at timestamptz,
  lifetime boolean not null default false,
  reminder_7d_sent boolean not null default false,
  reminder_3d_sent boolean not null default false,
  reminder_1d_sent boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint businesses_slug_format check (slug ~ '^[a-z0-9-]{3,80}$')
);

create index businesses_owner_idx on public.businesses(owner_id);
create index businesses_slug_idx on public.businesses(slug);

create trigger businesses_set_updated_at
before update on public.businesses
for each row execute function public.set_updated_at();

-- ============================================================
-- MENUS (multi-sucursal)
-- ============================================================
create table public.menus (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  is_active boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index menus_business_idx on public.menus(business_id);

-- ============================================================
-- SECTIONS
-- ============================================================
create table public.sections (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  menu_id uuid references public.menus(id) on delete cascade,
  name text not null,
  prep_time text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index sections_business_idx on public.sections(business_id);
create index sections_menu_idx on public.sections(menu_id);

-- ============================================================
-- PRODUCTS
-- ============================================================
create table public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  menu_id uuid references public.menus(id) on delete cascade,
  section_id uuid references public.sections(id) on delete cascade,
  name text not null,
  description text,
  price numeric(10,2) not null check (price >= 0),
  old_price numeric(10,2) check (old_price is null or old_price >= 0),
  image_url text,
  badge text,
  available boolean not null default true,
  stock integer check (stock is null or stock >= 0),
  prep_time text,
  featured boolean not null default false,
  variants jsonb not null default '[]'::jsonb,
  options jsonb not null default '[]'::jsonb,
  extras jsonb not null default '[]'::jsonb,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index products_business_idx on public.products(business_id);
create index products_section_idx on public.products(section_id);
create index products_featured_idx on public.products(business_id) where featured = true;

create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

-- ============================================================
-- ORDERS
-- ============================================================
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  menu_id uuid references public.menus(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_address text,
  status public.order_status not null default 'pending',
  subtotal numeric(10,2) not null default 0,
  discount numeric(10,2) not null default 0,
  delivery_cost numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  currency text not null default 'USD',
  notes text,
  scheduled_for timestamptz,
  whatsapp_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_business_idx on public.orders(business_id);
create index orders_status_idx on public.orders(business_id, status);

create trigger orders_set_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

-- ============================================================
-- ORDER ITEMS
-- ============================================================
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(10,2) not null default 0,
  quantity integer not null check (quantity > 0),
  notes text,
  options jsonb not null default '[]'::jsonb,
  extras jsonb not null default '[]'::jsonb,
  subtotal numeric(10,2) not null default 0
);

create index order_items_order_idx on public.order_items(order_id);

-- ============================================================
-- PAYMENTS / ALLPAYS
-- ============================================================
create table public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  plan public.plan_type not null,
  billing text not null check (billing in ('monthly', 'annual', 'once')),
  amount numeric(10,2) not null check (amount >= 0),
  currency text not null default 'USD',
  provider text not null default 'allpays',
  provider_payment_id text,
  pay_request_hash text,
  hosted_payment_url text,
  status public.payment_status not null default 'pending',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index payment_requests_business_idx on public.payment_requests(business_id);
create index payment_requests_provider_idx on public.payment_requests(provider, provider_payment_id);
create index payment_requests_hash_idx on public.payment_requests(pay_request_hash);

create table public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  plan public.plan_type not null,
  billing text not null check (billing in ('monthly', 'annual', 'once')),
  amount numeric(10,2) not null check (amount >= 0),
  currency text not null default 'USD',
  provider text not null default 'allpays',
  provider_payment_id text,
  provider_pay_request_hash text,
  provider_txid text,
  status public.payment_status not null default 'pending',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index payment_transactions_business_idx on public.payment_transactions(business_id);
create index payment_transactions_payment_idx on public.payment_transactions(provider, provider_payment_id);
-- Idempotencia del webhook: pay_request_hash (por intento de pago) y txid son únicos.
-- provider_payment_id NO es único: identifica el link de pago (se repite en cada compra).
create unique index payment_transactions_hash_unique
  on public.payment_transactions(provider, provider_pay_request_hash)
  where provider_pay_request_hash is not null;
create unique index payment_transactions_txid_unique
  on public.payment_transactions(provider, provider_txid)
  where provider_txid is not null;

-- ============================================================
-- LOCATIONS / SHIPPING ZONES / COUPONS / STAFF / ANALYTICS / PUSH
-- ============================================================
create table public.locations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  address text,
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.shipping_zones (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  cost numeric(10,2) not null default 0,
  min_order numeric(10,2) not null default 0,
  is_active boolean not null default true
);

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  code text not null,
  type public.coupon_type not null,
  value numeric(10,2) not null check (value >= 0),
  max_uses integer check (max_uses is null or max_uses >= 0),
  used_count integer not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (business_id, code)
);

create table public.staff_members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  email text,
  role public.staff_role not null default 'staff',
  permissions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  event_name text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index analytics_business_time_idx on public.analytics_events(business_id, created_at desc);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  endpoint text not null unique,
  keys jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.menus enable row level security;
alter table public.sections enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_requests enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.locations enable row level security;
alter table public.shipping_zones enable row level security;
alter table public.coupons enable row level security;
alter table public.staff_members enable row level security;
alter table public.analytics_events enable row level security;
alter table public.push_subscriptions enable row level security;

-- profiles
create policy "profile read own" on public.profiles
for select using (id = auth.uid() or public.is_admin());
create policy "profile update own" on public.profiles
for update using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

-- businesses
create policy "business owner read" on public.businesses
for select using (public.is_business_owner(id) or public.is_admin() or published = true);
create policy "business owner insert" on public.businesses
for insert with check (owner_id = auth.uid() or public.is_admin());
create policy "business owner update" on public.businesses
for update using (public.is_business_owner(id) or public.is_admin())
with check (public.is_business_owner(id) or public.is_admin());
create policy "business owner delete" on public.businesses
for delete using (public.is_business_owner(id) or public.is_admin());

-- menus
create policy "menus owner all" on public.menus
for all using (public.is_business_owner(business_id) or public.is_admin())
with check (public.is_business_owner(business_id) or public.is_admin());
create policy "menus public read" on public.menus
for select using (exists (
  select 1 from public.businesses b
  where b.id = menus.business_id and b.published = true
));

-- sections
create policy "sections owner all" on public.sections
for all using (public.is_business_owner(business_id) or public.is_admin())
with check (public.is_business_owner(business_id) or public.is_admin());
create policy "sections public read" on public.sections
for select using (exists (
  select 1 from public.businesses b
  where b.id = sections.business_id and b.published = true
));

-- products
create policy "products owner all" on public.products
for all using (public.is_business_owner(business_id) or public.is_admin())
with check (public.is_business_owner(business_id) or public.is_admin());
create policy "products public read" on public.products
for select using (
  exists (
    select 1 from public.businesses b
    where b.id = products.business_id and b.published = true
  )
  and available = true
);

-- orders (owner/admin only; public creation goes through API with service role)
create policy "orders owner all" on public.orders
for all using (public.is_business_owner(business_id) or public.is_admin())
with check (public.is_business_owner(business_id) or public.is_admin());

create policy "order_items owner all" on public.order_items
for all using (
  exists (select 1 from public.orders o where o.id = order_items.order_id and public.is_business_owner(o.business_id))
  or public.is_admin()
)
with check (
  exists (select 1 from public.orders o where o.id = order_items.order_id and public.is_business_owner(o.business_id))
  or public.is_admin()
);

-- payment requests/transactions: owner read; writes via server/service role
create policy "payments owner read" on public.payment_requests
for select using (public.is_business_owner(business_id) or public.is_admin());
create policy "payment_transactions owner read" on public.payment_transactions
for select using (public.is_business_owner(business_id) or public.is_admin());

-- locations / zones / coupons / staff / analytics / push: owner/admin
create policy "locations owner all" on public.locations
for all using (public.is_business_owner(business_id) or public.is_admin())
with check (public.is_business_owner(business_id) or public.is_admin());
create policy "shipping_zones owner all" on public.shipping_zones
for all using (public.is_business_owner(business_id) or public.is_admin())
with check (public.is_business_owner(business_id) or public.is_admin());
create policy "coupons owner all" on public.coupons
for all using (public.is_business_owner(business_id) or public.is_admin())
with check (public.is_business_owner(business_id) or public.is_admin());
create policy "staff owner all" on public.staff_members
for all using (public.is_business_owner(business_id) or public.is_admin())
with check (public.is_business_owner(business_id) or public.is_admin());
create policy "analytics owner all" on public.analytics_events
for all using (public.is_business_owner(business_id) or public.is_admin())
with check (public.is_business_owner(business_id) or public.is_admin());
create policy "push owner all" on public.push_subscriptions
for all using (public.is_business_owner(business_id) or public.is_admin())
with check (public.is_business_owner(business_id) or public.is_admin());

-- ============================================================
-- TRIGGER: crear perfil al registrarse
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ============================================================
-- STOCK: descuento atómico al crear un pedido (se llama desde el servidor)
-- ============================================================
create or replace function public.decrement_product_stock(p_product_id uuid, p_qty integer)
returns void
language sql
security definer
set search_path = public
as $$
  update public.products
  set stock = greatest(stock - p_qty, 0)
  where id = p_product_id and stock is not null;
$$;

revoke all on function public.decrement_product_stock(uuid, integer) from public;
grant execute on function public.decrement_product_stock(uuid, integer) to service_role;

-- ============================================================
-- PRIVILEGIOS (GRANTs)
-- Las políticas RLS filtran las filas; además hacen falta los privilegios de
-- tabla para anon, authenticated y service_role (el service_role de Supabase
-- tiene BYPASSRLS, pero también necesita GRANT sobre las tablas).
-- ============================================================
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated, service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;

reset check_function_bodies;