# FreshTrack — database setup

Create one Supabase project (free tier is enough for personal use), open **SQL Editor**, and run this file once. It creates the tables, the Row Level Security policies and the trigger that keeps profile and settings rows in sync with an authenticated user.

After it runs, add these values to `.env.local` (see `.env.example`):

- `NEXT_PUBLIC_SUPABASE_URL` — Project Settings → API → Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Project Settings → API → `anon` public key

Never use the `service_role` key in a browser or in a `NEXT_PUBLIC_*` variable. The anon key is safe to expose because every table has Row Level Security enabled.

Free tier notes to check yourself: Supabase pauses inactive projects and limits the number of free database rows, storage and monthly active users. The limits change over time, so read them on the Supabase dashboard before you rely on them. Supabase Auth has its own free-tier usage limit.

```sql
-- ============================================================
-- FreshTrack: schema, RLS policies and triggers
-- Run this file in the Supabase SQL Editor.
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- shared helper: is the current user the owner? ----------
create or replace function public.fresh_is_owner(owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select owner is not null and owner = (select auth.uid());
$$;

revoke all on function public.fresh_is_owner(uuid) from public;
grant execute on function public.fresh_is_owner(uuid) to authenticated;

-- ---------- updated_at trigger ----------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- categories ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_name text not null check (char_length(category_name) between 1 and 60),
  category_color text not null default '#176B45' check (category_color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  unique (user_id, lower(category_name))
);

-- ---------- products ----------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_name text not null check (char_length(product_name) between 1 and 120),
  description text check (char_length(description) <= 1000),
  category_id uuid references public.categories(id) on delete set null,
  brand text check (char_length(brand) <= 80),
  quantity numeric(12, 3) not null default 0 check (quantity >= 0),
  unit text not null default 'units' check (char_length(unit) between 1 and 30),
  purchase_price numeric(14, 2) not null default 0 check (purchase_price >= 0),
  currency text not null default 'LKR' check (char_length(currency) = 3),
  purchase_date date,
  expiry_date date,
  barcode text,
  image_url text,
  storage_location text check (char_length(storage_location) <= 80),
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_expiry_not_before_purchase check (
    purchase_date is null or expiry_date is null or expiry_date >= purchase_date
  )
);

create index if not exists products_user_id_idx on public.products (user_id);
create index if not exists products_user_expiry_idx on public.products (user_id, expiry_date);
create index if not exists products_category_idx on public.products (category_id);

-- ---------- notifications ----------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid references public.products(id) on delete cascade,
  notification_type text not null default 'expiry' check (
    notification_type in ('expiry', 'expired', 'low_stock', 'product_update', 'general')
  ),
  title text not null check (char_length(title) between 1 and 160),
  message text not null check (char_length(message) <= 1000),
  is_read boolean not null default false,
  scheduled_for timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, is_read, created_at desc);

-- ---------- activity logs ----------
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid references public.products(id) on delete cascade,
  action text not null check (char_length(action) between 1 and 60),
  description text check (char_length(description) <= 500),
  created_at timestamptz not null default now()
);

create index if not exists activity_logs_user_idx on public.activity_logs (user_id, created_at desc);

-- ---------- user settings ----------
create table if not exists public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  currency text not null default 'LKR' check (char_length(currency) = 3),
  timezone text not null default 'Asia/Colombo',
  expiry_warning_days integer not null default 3 check (expiry_warning_days between 0 and 60),
  notification_preferences jsonb not null default '{}'::jsonb,
  theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- updated_at triggers ----------
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch
  before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists categories_touch on public.categories;
create trigger categories_touch
  before update on public.categories
  for each row execute function public.touch_updated_at();

drop trigger if exists products_touch on public.products;
create trigger products_touch
  before update on public.products
  for each row execute function public.touch_updated_at();

drop trigger if exists notifications_touch on public.notifications;
create trigger notifications_touch
  before update on public.notifications
  for each row execute function public.touch_updated_at();

drop trigger if exists user_settings_touch on public.user_settings;
create trigger user_settings_touch
  before update on public.user_settings
  for each row execute function public.touch_updated_at();

-- ---------- new user: profile, default category set, default settings ----------
create or replace function public.fresh_track_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1))
  );

  insert into public.user_settings (user_id, currency, timezone, expiry_warning_days)
  values (new.id, 'LKR', 'Asia/Colombo', 3);

  insert into public.categories (user_id, category_name, category_color) values
    (new.id, 'Dairy', '#176B45'),
    (new.id, 'Fruits', '#31A36B'),
    (new.id, 'Vegetables', '#6DA85A'),
    (new.id, 'Bakery', '#C99A4E'),
    (new.id, 'Meat', '#B46B6B'),
    (new.id, 'Beverages', '#4E7FBF'),
    (new.id, 'Frozen', '#4E9DBF'),
    (new.id, 'Other', '#7C8A82');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.fresh_track_new_user();

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;
alter table public.user_settings enable row level security;

-- The `user_id` column is the owner. Every policy checks it against auth.uid(),
-- so a client cannot pass someone else's user_id in a request.

-- profiles
create policy profiles_select_own on public.profiles
  for select to authenticated using (public.fresh_is_owner(id));
create policy profiles_update_own on public.profiles
  for update to authenticated using (public.fresh_is_owner(id)) with check (public.fresh_is_owner(id));

-- categories
create policy categories_select_own on public.categories
  for select to authenticated using (public.fresh_is_owner(user_id));
create policy categories_insert_own on public.categories
  for insert to authenticated with check (public.fresh_is_owner(user_id));
create policy categories_update_own on public.categories
  for update to authenticated using (public.fresh_is_owner(user_id)) with check (public.fresh_is_owner(user_id));
create policy categories_delete_own on public.categories
  for delete to authenticated using (public.fresh_is_owner(user_id));

-- products
create policy products_select_own on public.products
  for select to authenticated using (public.fresh_is_owner(user_id));
create policy products_insert_own on public.products
  for insert to authenticated with check (public.fresh_is_owner(user_id));
create policy products_update_own on public.products
  for update to authenticated using (public.fresh_is_owner(user_id)) with check (public.fresh_is_owner(user_id));
create policy products_delete_own on public.products
  for delete to authenticated using (public.fresh_is_owner(user_id));

-- notifications
create policy notifications_select_own on public.notifications
  for select to authenticated using (public.fresh_is_owner(user_id));
create policy notifications_update_own on public.notifications
  for update to authenticated using (public.fresh_is_owner(user_id)) with check (public.fresh_is_owner(user_id));
create policy notifications_delete_own on public.notifications
  for delete to authenticated using (public.fresh_is_owner(user_id));
create policy notifications_insert_own on public.notifications
  for insert to authenticated with check (public.fresh_is_owner(user_id));

-- activity_logs
create policy activity_logs_select_own on public.activity_logs
  for select to authenticated using (public.fresh_is_owner(user_id));
create policy activity_logs_insert_own on public.activity_logs
  for insert to authenticated with check (public.fresh_is_owner(user_id));

-- user_settings
create policy user_settings_select_own on public.user_settings
  for select to authenticated using (public.fresh_is_owner(user_id));
create policy user_settings_update_own on public.user_settings
  for update to authenticated using (public.fresh_is_owner(user_id)) with check (public.fresh_is_owner(user_id));
