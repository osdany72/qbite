-- Qbite — métodos de pago por negocio + propina en pedidos
-- Migración 0004

-- ============================================================
-- NUEVA TABLA: payment_methods (configuración por negocio)
-- ============================================================
create table if not exists public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  method_type text not null check (method_type in ('cash', 'transfermovil', 'enzona', 'paypal', 'stripe', 'mercadopago', 'custom')),
  enabled boolean not null default false,
  discount_percent numeric(5,2) not null default 0,
  account_info jsonb not null default '{}'::jsonb,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, method_type)
);

create index payment_methods_business_idx on public.payment_methods(business_id);

drop trigger if exists payment_methods_set_updated_at on public.payment_methods;
create trigger payment_methods_set_updated_at
before update on public.payment_methods
for each row execute function public.set_updated_at();

-- RLS
alter table public.payment_methods enable row level security;
drop policy if exists "payment_methods owner all" on public.payment_methods;
create policy "payment_methods owner all" on public.payment_methods
for all using (public.is_business_owner(business_id) or public.is_admin())
with check (public.is_business_owner(business_id) or public.is_admin());

-- ============================================================
-- NUEVOS CAMPOS EN ORDERS: payment_method, payment_discount, tip
-- ============================================================
alter table public.orders
  add column if not exists payment_method text,
  add column if not exists payment_discount numeric(10,2) not null default 0,
  add column if not exists tip_amount numeric(10,2) not null default 0,
  add column if not exists tip_percent numeric(5,2) not null default 0;

-- ============================================================
-- NUEVA TABLA: tip_settings (configuración de propina por negocio)
-- ============================================================
create table if not exists public.tip_settings (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade unique,
  enabled boolean not null default false,
  options jsonb not null default '[0, 5, 10, 15, 20]'::jsonb,
  custom_allowed boolean not null default true,
  label text not null default '¿Deseas dejar propina?',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.tip_settings enable row level security;
drop policy if exists "tip_settings owner all" on public.tip_settings;
create policy "tip_settings owner all" on public.tip_settings
for all using (public.is_business_owner(business_id) or public.is_admin())
with check (public.is_business_owner(business_id) or public.is_admin());

drop trigger if exists tip_settings_set_updated_at on public.tip_settings;
create trigger tip_settings_set_updated_at
before update on public.tip_settings
for each row execute function public.set_updated_at();

-- ============================================================
-- GRANTS
-- ============================================================
grant select, insert, update, delete on public.payment_methods to anon, authenticated, service_role;
grant select, insert, update, delete on public.tip_settings to anon, authenticated, service_role;