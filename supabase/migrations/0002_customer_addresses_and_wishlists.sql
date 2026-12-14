-- OriginArc Step 3 Migration: Customer Saved Addresses & Wishlist
-- Applies to Supabase PostgreSQL with strict owner-only Row Level Security (RLS).

-- 1. Customer Saved Addresses (India default)
create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null,
  phone text not null,
  house_flat text not null,
  street text not null,
  area text not null,
  city text not null,
  state text not null,
  pin_code text not null,
  country text not null default 'India',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_addresses_user_id
  on public.customer_addresses(user_id);

drop trigger if exists trg_customer_addresses_updated_at on public.customer_addresses;
create trigger trg_customer_addresses_updated_at
  before update on public.customer_addresses
  for each row
  execute function public.set_updated_at();

-- Guarantee at most one default address per user
create or replace function public.ensure_single_default_address()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_default is true then
    update public.customer_addresses
      set is_default = false
      where user_id = new.user_id and id <> new.id and is_default = true;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_customer_addresses_single_default on public.customer_addresses;
create trigger trg_customer_addresses_single_default
  after insert or update of is_default on public.customer_addresses
  for each row
  when (new.is_default is true)
  execute function public.ensure_single_default_address();

alter table public.customer_addresses enable row level security;

drop policy if exists "Customers manage own addresses" on public.customer_addresses;
create policy "Customers manage own addresses"
  on public.customer_addresses
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Customer Wishlist Items
create table if not exists public.customer_wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_slug text not null,
  created_at timestamptz not null default now(),
  unique (user_id, product_slug)
);

create index if not exists idx_customer_wishlist_user_id
  on public.customer_wishlist_items(user_id);

alter table public.customer_wishlist_items enable row level security;

drop policy if exists "Customers manage own wishlist" on public.customer_wishlist_items;
create policy "Customers manage own wishlist"
  on public.customer_wishlist_items
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
