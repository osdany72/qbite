-- ============================================================
-- Secretos de links de pago dinámicos de AllPays
-- Cada checkout crea su propio link con callback_url?ref=<solicitud>.
-- El payment_secret se guarda aquí (solo service_role) para verificar la
-- firma X-AllPays-Signature del webhook. No debe ser legible por anon/authenticated.
-- ============================================================
create table if not exists public.payment_link_secrets (
  payment_id text primary key,
  secret text not null,
  created_at timestamptz not null default now()
);

alter table public.payment_link_secrets enable row level security;

revoke all on table public.payment_link_secrets from public, anon, authenticated;
grant select, insert, update, delete on table public.payment_link_secrets to service_role;
