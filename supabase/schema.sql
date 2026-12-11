-- Scentory schema. Paste this whole file into the Supabase SQL editor and run it.
-- Every table is protected by row level security: a user sees and changes only
-- rows where user_id = auth.uid().

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- One row per user.
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  display_name text,
  city text,
  budget_min_sar numeric,
  budget_max_sar numeric,
  currency text default 'SAR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  favoured_notes text[] not null default '{}',
  disliked_notes text[] not null default '{}',
  favoured_accords text[] not null default '{}',
  disliked_accords text[] not null default '{}',
  favoured_families text[] not null default '{}',
  disliked_families text[] not null default '{}',
  favoured_brands text[] not null default '{}',
  excluded_brands text[] not null default '{}',
  concentration text,
  occasions text[] not null default '{}',
  seasons text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.collection_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  fragrance_id text not null,
  bottle_size_ml numeric,
  quantity integer not null default 1,
  purchase_date date,
  purchase_price_sar numeric,
  retailer text,
  batch_code text,
  remaining_pct integer,
  personal_rating integer,
  notes text,
  status text not null default 'owned' check (status in ('owned', 'sold', 'gifted', 'finished')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  fragrance_id text not null,
  note text,
  priority text not null default 'Medium' check (priority in ('High', 'Medium', 'Low')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  fragrance_id text,
  worn_on date not null default current_date,
  occasion text,
  weather text,
  rating integer,
  text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.fragrance_ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  fragrance_id text not null,
  rating integer not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, fragrance_id)
);

-- Usage log for rate limiting later. The server writes it with the service role.
create table if not exists public.ai_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  ip_hash text,
  route text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes
create index if not exists profiles_user_id_idx on public.profiles (user_id);
create index if not exists preferences_user_id_idx on public.preferences (user_id);
create index if not exists collection_items_user_id_idx on public.collection_items (user_id);
create index if not exists collection_items_fragrance_id_idx on public.collection_items (fragrance_id);
create index if not exists wishlist_items_user_id_idx on public.wishlist_items (user_id);
create index if not exists wishlist_items_fragrance_id_idx on public.wishlist_items (fragrance_id);
create index if not exists journal_entries_user_id_idx on public.journal_entries (user_id);
create index if not exists journal_entries_fragrance_id_idx on public.journal_entries (fragrance_id);
create index if not exists fragrance_ratings_user_id_idx on public.fragrance_ratings (user_id);
create index if not exists fragrance_ratings_fragrance_id_idx on public.fragrance_ratings (fragrance_id);
create index if not exists ai_requests_user_id_idx on public.ai_requests (user_id);
create index if not exists ai_requests_created_at_idx on public.ai_requests (created_at);

-- updated_at triggers
drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
drop trigger if exists preferences_updated_at on public.preferences;
create trigger preferences_updated_at before update on public.preferences
  for each row execute function public.set_updated_at();
drop trigger if exists collection_items_updated_at on public.collection_items;
create trigger collection_items_updated_at before update on public.collection_items
  for each row execute function public.set_updated_at();
drop trigger if exists wishlist_items_updated_at on public.wishlist_items;
create trigger wishlist_items_updated_at before update on public.wishlist_items
  for each row execute function public.set_updated_at();
drop trigger if exists journal_entries_updated_at on public.journal_entries;
create trigger journal_entries_updated_at before update on public.journal_entries
  for each row execute function public.set_updated_at();
drop trigger if exists fragrance_ratings_updated_at on public.fragrance_ratings;
create trigger fragrance_ratings_updated_at before update on public.fragrance_ratings
  for each row execute function public.set_updated_at();

-- Row level security
alter table public.profiles enable row level security;
alter table public.preferences enable row level security;
alter table public.collection_items enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.journal_entries enable row level security;
alter table public.fragrance_ratings enable row level security;
alter table public.ai_requests enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own preferences" on public.preferences;
create policy "own preferences" on public.preferences
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own collection" on public.collection_items;
create policy "own collection" on public.collection_items
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own wishlist" on public.wishlist_items;
create policy "own wishlist" on public.wishlist_items
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own journal" on public.journal_entries;
create policy "own journal" on public.journal_entries
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own ratings" on public.fragrance_ratings;
create policy "own ratings" on public.fragrance_ratings
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own ai requests" on public.ai_requests;
create policy "own ai requests" on public.ai_requests
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Reviews written in the app. External licensed reviews are not stored here.
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  fragrance_id text not null,
  rating integer not null check (rating between 1 and 5),
  longevity integer check (longevity between 1 and 5),
  projection integer check (projection between 1 and 5),
  sillage integer check (sillage between 1 and 5),
  would_buy_again boolean,
  occasion text,
  review text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, fragrance_id)
);

create index if not exists reviews_user_id_idx on public.reviews (user_id);
create index if not exists reviews_fragrance_id_idx on public.reviews (fragrance_id);

drop trigger if exists reviews_updated_at on public.reviews;
create trigger reviews_updated_at before update on public.reviews
  for each row execute function public.set_updated_at();

alter table public.reviews enable row level security;

drop policy if exists "reviews are public to read" on public.reviews;
create policy "reviews are public to read" on public.reviews
  for select using (true);

drop policy if exists "own review insert" on public.reviews;
create policy "own review insert" on public.reviews
  for insert with check (user_id = auth.uid());

drop policy if exists "own review update" on public.reviews;
create policy "own review update" on public.reviews
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own review delete" on public.reviews;
create policy "own review delete" on public.reviews
  for delete using (user_id = auth.uid());
