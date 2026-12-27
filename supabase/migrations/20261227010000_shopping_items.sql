-- Shopping list items for FreshTrack.
create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_name text not null,
  quantity numeric not null default 1,
  unit text not null default 'units',
  is_purchased boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists shopping_items_user_id_idx on public.shopping_items(user_id);

alter table public.shopping_items enable row level security;

create policy "Users can view their shopping items"
  on public.shopping_items for select
  using (auth.uid() = user_id);

create policy "Users can insert their shopping items"
  on public.shopping_items for insert
  with check (auth.uid() = user_id);

create policy "Users can update their shopping items"
  on public.shopping_items for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their shopping items"
  on public.shopping_items for delete
  using (auth.uid() = user_id);

create or replace function public.set_shopping_items_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists shopping_items_updated_at on public.shopping_items;
create trigger shopping_items_updated_at
  before update on public.shopping_items
  for each row execute function public.set_shopping_items_updated_at();
