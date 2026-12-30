-- Reseñas de dueños de negocio sobre Qbite (1 a 5 estrellas, con medias).
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid references public.businesses(id) on delete set null,
  rating numeric(2,1) not null
    check (rating >= 0.5 and rating <= 5 and (rating * 2) = floor(rating * 2)),
  comment text,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reviews_created_at_idx on public.reviews (created_at desc);
create index if not exists reviews_featured_idx on public.reviews (featured) where featured = true;

alter table public.reviews enable row level security;

drop policy if exists reviews_public_read on public.reviews;
create policy reviews_public_read on public.reviews
  for select using (true);

drop policy if exists reviews_owner_insert on public.reviews;
create policy reviews_owner_insert on public.reviews
  for insert with check (auth.uid() = user_id);

drop policy if exists reviews_owner_update on public.reviews;
create policy reviews_owner_update on public.reviews
  for update using (auth.uid() = user_id);

drop policy if exists reviews_owner_delete on public.reviews;
create policy reviews_owner_delete on public.reviews
  for delete using (auth.uid() = user_id);