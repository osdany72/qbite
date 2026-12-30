-- Programa de referidos: cada usuario tiene un código; quien se registra con él
-- y paga un plan otorga 1 mes gratis al referidor y al referido.
create table if not exists public.referral_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users(id) on delete cascade,
  referred_id uuid not null references auth.users(id) on delete cascade,
  code text not null,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'credited')),
  created_at timestamptz not null default now(),
  unique (referrer_id, referred_id)
);

create index if not exists referrals_referrer_idx on public.referrals (referrer_id);
create index if not exists referrals_referred_idx on public.referrals (referred_id);
create index if not exists referrals_code_idx on public.referrals (code);

alter table public.referral_codes enable row level security;
alter table public.referrals enable row level security;

drop policy if exists referral_codes_self_read on public.referral_codes;
create policy referral_codes_self_read on public.referral_codes
  for select using (auth.uid() = user_id);

drop policy if exists referral_codes_self_insert on public.referral_codes;
create policy referral_codes_self_insert on public.referral_codes
  for insert with check (auth.uid() = user_id);

drop policy if exists referrals_self_read on public.referrals;
create policy referrals_self_read on public.referrals
  for select using (auth.uid() = referrer_id or auth.uid() = referred_id);

drop policy if exists referrals_self_insert on public.referrals;
create policy referrals_self_insert on public.referrals
  for insert with check (auth.uid() = referred_id);