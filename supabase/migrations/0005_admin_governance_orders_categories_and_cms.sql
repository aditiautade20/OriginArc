-- OriginArc Step 6 Migration: Owner/Admin Governance, Multi-Brand Orders, Payments Ledger,
-- Dynamic Shop Categories, Homepage CMS, Impact Registry, Platform Settings, and Immutable Audit Logs.

-- 1. Extend profiles safely for Admin Customer Management (account suspension + admin read access)
alter table public.profiles
  add column if not exists account_status text not null default 'active'
  check (account_status in ('active', 'suspended'));

create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('originarc.internal_role_update', true) = 'true' or public.is_admin() then
    return new;
  end if;

  if auth.role() = 'authenticated' and (
    new.role is distinct from old.role
    or new.account_status is distinct from old.account_status
  ) then
    raise exception 'Role and account status modification is restricted to platform administrators.';
  end if;
  return new;
end;
$$;

drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
  on public.profiles
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can update customer account status" on public.profiles;
create policy "Admins can update customer account status"
  on public.profiles
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Also prevent brand/customer owners from switching account_status on their own profile row
drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. Immutable Platform Admin Audit Logs
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action_type text not null,
  target_table text not null,
  target_id text,
  target_label text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created_at
  on public.admin_audit_logs(created_at desc);

create index if not exists idx_admin_audit_logs_action
  on public.admin_audit_logs(action_type, target_table);

alter table public.admin_audit_logs enable row level security;

drop policy if exists "Admins can read audit logs" on public.admin_audit_logs;
create policy "Admins can read audit logs"
  on public.admin_audit_logs
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can insert audit logs" on public.admin_audit_logs;
create policy "Admins can insert audit logs"
  on public.admin_audit_logs
  for insert
  to authenticated
  with check (public.is_admin() and actor_id = auth.uid());

-- Helper to insert audit events safely inside triggers and RPCs
create or replace function public.log_admin_action(
  p_action_type text,
  p_target_table text,
  p_target_id text,
  p_target_label text,
  p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.admin_audit_logs (
    actor_id,
    action_type,
    target_table,
    target_id,
    target_label,
    details
  )
  values (
    auth.uid(),
    p_action_type,
    p_target_table,
    p_target_id,
    p_target_label,
    coalesce(p_details, '{}'::jsonb)
  );
end;
$$;

-- 3. Marketplace Categories (Gender & Product Types)
create table if not exists public.marketplace_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  kind text not null check (kind in ('gender', 'product_type')),
  description text,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_marketplace_categories_kind_order
  on public.marketplace_categories(kind, sort_order asc)
  where archived_at is null;

drop trigger if exists trg_marketplace_categories_updated_at on public.marketplace_categories;
create trigger trg_marketplace_categories_updated_at
  before update on public.marketplace_categories
  for each row
  execute function public.set_updated_at();

-- Prevent hard deletion if category is linked to active products
create or replace function public.prevent_delete_assigned_category()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1
    from public.products p
    where (p.product_category = old.name or p.gender_category = old.name)
      and p.archived_at is null
  ) then
    raise exception 'Category "%" is currently assigned to existing products. Reassign products or archive the category instead.', old.name;
  end if;
  return old;
end;
$$;

drop trigger if exists trg_categories_prevent_delete_with_products on public.marketplace_categories;
create trigger trg_categories_prevent_delete_with_products
  before delete on public.marketplace_categories
  for each row
  execute function public.prevent_delete_assigned_category();

alter table public.marketplace_categories enable row level security;

drop policy if exists "Public can view visible active categories" on public.marketplace_categories;
create policy "Public can view visible active categories"
  on public.marketplace_categories
  for select
  to anon, authenticated
  using ((is_visible = true and archived_at is null) or public.is_admin());

drop policy if exists "Admins manage categories" on public.marketplace_categories;
create policy "Admins manage categories"
  on public.marketplace_categories
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Seed initial Gender and Product Type categories idempotently
insert into public.marketplace_categories (name, slug, kind, sort_order, is_visible)
values
  ('Women', 'women', 'gender', 1, true),
  ('Men', 'men', 'gender', 2, true),
  ('Unisex', 'unisex', 'gender', 3, true),
  ('T-Shirts', 't-shirts', 'product_type', 10, true),
  ('Shirts', 'shirts', 'product_type', 20, true),
  ('Tops', 'tops', 'product_type', 30, true),
  ('Dresses', 'dresses', 'product_type', 40, true),
  ('Trousers & Pants', 'trousers-pants', 'product_type', 50, true),
  ('Jeans', 'jeans', 'product_type', 60, true),
  ('Skirts', 'skirts', 'product_type', 70, true),
  ('Shorts', 'shorts', 'product_type', 80, true),
  ('Jackets', 'jackets', 'product_type', 90, true),
  ('Activewear', 'activewear', 'product_type', 100, true),
  ('Lounge & Sleepwear', 'lounge-sleepwear', 'product_type', 110, true),
  ('Accessories', 'accessories', 'product_type', 120, true),
  ('Bags', 'bags', 'product_type', 130, true)
on conflict (slug) do nothing;

-- 4. Multi-Brand Orders, Vendor Orders, Order Items & Verified Payments Ledger
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default (
    'OA-ORD-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
  ),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'Pending' check (
    status in (
      'Pending',
      'Confirmed',
      'Processing',
      'Shipped',
      'Delivered',
      'Cancelled',
      'Refunded'
    )
  ),
  payment_status text not null default 'Pending' check (
    payment_status in ('Pending', 'Paid', 'Failed', 'Refunded', 'Partially Refunded')
  ),
  fulfilment_status text not null default 'Pending' check (
    fulfilment_status in ('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled')
  ),
  currency text not null default 'INR' check (currency = 'INR'),
  subtotal_inr numeric(12, 2) not null default 0 check (subtotal_inr >= 0),
  discount_inr numeric(12, 2) not null default 0 check (discount_inr >= 0),
  shipping_inr numeric(12, 2) not null default 0 check (shipping_inr >= 0),
  total_inr numeric(12, 2) not null default 0 check (total_inr >= 0),
  shipping_address jsonb not null default '{}'::jsonb,
  customer_notes text,
  placed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_customer on public.orders(customer_id, created_at desc);
create index if not exists idx_orders_status on public.orders(status, payment_status);

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row
  execute function public.set_updated_at();

alter table public.orders enable row level security;

drop policy if exists "Customers view own orders" on public.orders;
create policy "Customers view own orders"
  on public.orders
  for select
  to authenticated
  using (customer_id = auth.uid() or public.is_admin());

drop policy if exists "Admins manage all orders" on public.orders;
create policy "Admins manage all orders"
  on public.orders
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.vendor_orders (
  id uuid primary key default gen_random_uuid(),
  vendor_order_number text not null unique default (
    'OA-VO-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
  ),
  parent_order_id uuid not null references public.orders(id) on delete cascade,
  brand_id uuid not null references public.brands(id) on delete restrict,
  fulfilment_status text not null default 'Pending' check (
    fulfilment_status in ('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled')
  ),
  subtotal_inr numeric(12, 2) not null default 0 check (subtotal_inr >= 0),
  commission_rate_pct numeric(5, 2) not null default 15.00 check (commission_rate_pct >= 0 and commission_rate_pct <= 100),
  platform_commission_inr numeric(12, 2) not null default 0 check (platform_commission_inr >= 0),
  brand_payout_due_inr numeric(12, 2) not null default 0 check (brand_payout_due_inr >= 0),
  payout_status text not null default 'Awaiting Settlement' check (
    payout_status in ('Awaiting Settlement', 'Scheduled', 'Settled', 'On Hold')
  ),
  carrier_name text,
  tracking_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_vendor_orders_parent on public.vendor_orders(parent_order_id);
create index if not exists idx_vendor_orders_brand on public.vendor_orders(brand_id, created_at desc);

drop trigger if exists trg_vendor_orders_updated_at on public.vendor_orders;
create trigger trg_vendor_orders_updated_at
  before update on public.vendor_orders
  for each row
  execute function public.set_updated_at();

alter table public.vendor_orders enable row level security;

drop policy if exists "Brands and admins view scoped vendor orders" on public.vendor_orders;
create policy "Brands and admins view scoped vendor orders"
  on public.vendor_orders
  for select
  to authenticated
  using (
    brand_id = public.get_my_approved_brand_id()
    or public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = parent_order_id and o.customer_id = auth.uid()
    )
  );

drop policy if exists "Admins manage vendor orders" on public.vendor_orders;
create policy "Admins manage vendor orders"
  on public.vendor_orders
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  vendor_order_id uuid not null references public.vendor_orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  brand_id uuid not null references public.brands(id) on delete restrict,
  product_name text not null,
  sku text not null,
  size text,
  color text,
  quantity integer not null check (quantity > 0),
  unit_price_inr numeric(12, 2) not null check (unit_price_inr >= 0),
  line_total_inr numeric(12, 2) not null check (line_total_inr >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_order_items_vendor_order on public.order_items(vendor_order_id);

alter table public.order_items enable row level security;

drop policy if exists "Authorized actors view order items" on public.order_items;
create policy "Authorized actors view order items"
  on public.order_items
  for select
  to authenticated
  using (
    brand_id = public.get_my_approved_brand_id()
    or public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.customer_id = auth.uid()
    )
  );

drop policy if exists "Admins manage order items" on public.order_items;
create policy "Admins manage order items"
  on public.order_items
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null default 'razorpay',
  provider_payment_id text,
  provider_order_id text,
  amount_inr numeric(12, 2) not null check (amount_inr >= 0),
  currency text not null default 'INR' check (currency = 'INR'),
  status text not null default 'Pending' check (
    status in ('Pending', 'Authorized', 'Captured', 'Failed', 'Refunded')
  ),
  verified_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_order on public.payments(order_id);
create index if not exists idx_payments_status on public.payments(status);

drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at
  before update on public.payments
  for each row
  execute function public.set_updated_at();

alter table public.payments enable row level security;

drop policy if exists "Admins and order owners view payments" on public.payments;
create policy "Admins and order owners view payments"
  on public.payments
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.customer_id = auth.uid()
    )
  );

drop policy if exists "Admins manage payments" on public.payments;
create policy "Admins manage payments"
  on public.payments
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5. Homepage CMS Sections
create table if not exists public.homepage_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text not null unique,
  title text not null,
  sort_order integer not null default 0,
  is_enabled boolean not null default true,
  content jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_homepage_sections_updated_at on public.homepage_sections;
create trigger trg_homepage_sections_updated_at
  before update on public.homepage_sections
  for each row
  execute function public.set_updated_at();

alter table public.homepage_sections enable row level security;

drop policy if exists "Public can read enabled homepage sections" on public.homepage_sections;
create policy "Public can read enabled homepage sections"
  on public.homepage_sections
  for select
  to anon, authenticated
  using (is_enabled = true or public.is_admin());

drop policy if exists "Admins manage homepage sections" on public.homepage_sections;
create policy "Admins manage homepage sections"
  on public.homepage_sections
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

insert into public.homepage_sections (section_key, title, sort_order, is_enabled, content)
values
  (
    'hero',
    'Editorial Hero',
    1,
    true,
    '{
      "eyebrow": "OriginArc · Curated Circular Marketplace",
      "headline": "Fashion That Returns to the Earth.",
      "subheading": "Discover verified circular, biodegradable, and agri-waste fashion — curated from pioneers like BANANA labs, CALIDA, and Wellicious.",
      "primaryCtaLabel": "Explore the Edit",
      "primaryCtaTo": "/shop",
      "secondaryCtaLabel": "How Circularity Works",
      "secondaryCtaTo": "/material-lab",
      "imageUrl": ""
    }'::jsonb
  ),
  (
    'featured_categories',
    'Shop by Category',
    2,
    true,
    '{"eyebrow": "Departments", "heading": "Explore Conscious Wardrobe Pillars", "description": "Curated garment categories crafted with organic textiles, regenerative cellulosics, and post-harvest agricultural residues."}'::jsonb
  ),
  (
    'featured_brands',
    'Curated Partner Brands',
    3,
    true,
    '{"eyebrow": "Founding & Partner Houses", "heading": "Curated Brand Partners"}'::jsonb
  ),
  (
    'waste_to_wardrobe',
    'From Waste to Wardrobe & Material Lab',
    4,
    true,
    '{"eyebrow": "Material Provenance", "heading": "From Waste to Wardrobe.", "description": "Discover how agricultural by-products become beautiful, wearable materials."}'::jsonb
  ),
  (
    'featured_products',
    'Featured Products (The Conscious Edit)',
    5,
    true,
    '{"eyebrow": "Curated Selection", "heading": "The Conscious Edit."}'::jsonb
  ),
  (
    'impact_banner',
    'Circularity & Impact Highlights',
    6,
    true,
    '{"eyebrow": "Measured Integrity", "heading": "Better Fashion Begins with Better Choices."}'::jsonb
  ),
  (
    'about_spotlight',
    'About OriginArc Editorial Callout',
    7,
    false,
    '{"eyebrow": "Our Story", "heading": "Fashion With a More Thoughtful Beginning.", "description": "Bringing transparent circular fashion brands together on one accountable marketplace."}'::jsonb
  ),
  (
    'newsletter',
    'Circular Movement Newsletter',
    8,
    true,
    '{"heading": "Join the Circular Movement.", "subheading": "Discover thoughtful fashion, new collections and stories behind better materials."}'::jsonb
  )
on conflict (section_key) do nothing;

-- 6. Impact & Sustainability Registry
create table if not exists public.impact_records (
  id uuid primary key default gen_random_uuid(),
  record_type text not null check (
    record_type in ('material', 'certification', 'claim', 'circularity_note', 'statistic')
  ),
  title text not null,
  summary text not null,
  source_name text not null,
  source_url text,
  supporting_evidence text not null,
  is_published boolean not null default false,
  sort_order integer not null default 0,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_impact_records_updated_at on public.impact_records;
create trigger trg_impact_records_updated_at
  before update on public.impact_records
  for each row
  execute function public.set_updated_at();

alter table public.impact_records enable row level security;

drop policy if exists "Public reads published evidence-backed impact records" on public.impact_records;
create policy "Public reads published evidence-backed impact records"
  on public.impact_records
  for select
  to anon, authenticated
  using (is_published = true or public.is_admin());

drop policy if exists "Admins manage impact records" on public.impact_records;
create policy "Admins manage impact records"
  on public.impact_records
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 7. Marketplace Platform Settings (Single Row)
create table if not exists public.platform_settings (
  id integer primary key default 1 check (id = 1),
  marketplace_name text not null default 'OriginArc',
  contact_email text not null default 'concierge@originarc.example',
  contact_phone text not null default '+91 00000 00000',
  default_currency text not null default 'INR' check (default_currency = 'INR'),
  commission_rate_pct numeric(5, 2) not null default 15.00 check (commission_rate_pct >= 0 and commission_rate_pct <= 100),
  require_brand_approval boolean not null default true,
  require_product_approval boolean not null default true,
  allow_guest_browse boolean not null default true,
  order_notifications_enabled boolean not null default true,
  razorpay_integrated boolean not null default false,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_platform_settings_updated_at on public.platform_settings;
create trigger trg_platform_settings_updated_at
  before update on public.platform_settings
  for each row
  execute function public.set_updated_at();

alter table public.platform_settings enable row level security;

drop policy if exists "Admins view and manage platform settings" on public.platform_settings;
create policy "Admins view and manage platform settings"
  on public.platform_settings
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

insert into public.platform_settings (id) values (1) on conflict (id) do nothing;

-- 8. Owner/Admin Server-Side Brand Status Management & Audit Integration
create or replace function public.admin_manage_brand(
  p_brand_id uuid,
  p_status text,
  p_notes text default null
)
returns public.brands
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid := auth.uid();
  v_brand public.brands;
  v_prev_status text;
  v_clean_notes text := nullif(trim(coalesce(p_notes, '')), '');
begin
  if v_admin_id is null or not public.is_admin() then
    raise exception 'Forbidden: OriginArc owner/admin privileges are required.';
  end if;

  if p_status not in ('approved', 'suspended', 'rejected') then
    raise exception 'Invalid brand status transition: %', p_status;
  end if;

  select * into v_brand from public.brands where id = p_brand_id for update;
  if not found then
    raise exception 'Brand record not found.';
  end if;

  v_prev_status := v_brand.status;

  perform set_config('originarc.internal_role_update', 'true', true);

  update public.brands
     set status = p_status,
         approved_by = case when p_status = 'approved' then v_admin_id else approved_by end,
         approved_at = case when p_status = 'approved' and approved_at is null then now() else approved_at end
   where id = p_brand_id
  returning * into v_brand;

  -- If suspending a brand, ensure any pending or published products do not stay publicly exposed
  if p_status = 'suspended' then
    perform set_config('originarc.internal_product_review', 'true', true);
    update public.products
       set status = 'Draft'
     where brand_id = p_brand_id
       and status = 'Published';
    perform set_config('originarc.internal_product_review', 'false', true);
  end if;

  perform set_config('originarc.internal_role_update', 'false', true);

  perform public.log_admin_action(
    case
      when p_status = 'suspended' then 'brand_suspended'
      when p_status = 'approved' and v_prev_status = 'suspended' then 'brand_reactivated'
      else 'brand_status_updated'
    end,
    'brands',
    v_brand.id::text,
    v_brand.name,
    jsonb_build_object(
      'previous_status', v_prev_status,
      'new_status', p_status,
      'notes', v_clean_notes
    )
  );

  return v_brand;
end;
$$;

-- Also write audit log records automatically whenever brand applications, products, or change requests are reviewed
create or replace function public.audit_brand_application_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() and new.status is distinct from old.status then
    perform public.log_admin_action(
      'brand_application_' || lower(replace(new.status, ' ', '_')),
      'brand_applications',
      new.id::text,
      new.brand_name,
      jsonb_build_object(
        'application_ref', new.application_ref,
        'previous_status', old.status,
        'new_status', new.status,
        'feedback', coalesce(new.admin_feedback, new.rejection_reason, new.info_requested_message)
      )
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_audit_brand_application_review on public.brand_applications;
create trigger trg_audit_brand_application_review
  after update on public.brand_applications
  for each row
  execute function public.audit_brand_application_review();

create or replace function public.audit_product_admin_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    perform public.log_admin_action(
      case
        when new.status is distinct from old.status and new.status = 'Published' then 'product_approved'
        when new.status is distinct from old.status and new.status = 'Rejected' then 'product_rejected'
        when new.status is distinct from old.status and new.status = 'Changes Requested' then 'product_changes_requested'
        when new.archived_at is not null and old.archived_at is null then 'product_archived'
        when new.status is distinct from old.status and new.status = 'Draft' and old.status = 'Published' then 'product_unpublished'
        else 'product_edited_by_admin'
      end,
      'products',
      new.id::text,
      new.name,
      jsonb_build_object(
        'sku', new.sku,
        'previous_status', old.status,
        'new_status', new.status,
        'feedback', coalesce(new.admin_feedback, new.rejection_reason)
      )
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_audit_product_admin_changes on public.products;
create trigger trg_audit_product_admin_changes
  after update on public.products
  for each row
  execute function public.audit_product_admin_changes();

-- Prevent permanent deletion of brands associated with products or vendor orders
create or replace function public.prevent_delete_brand_with_records()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.products p where p.brand_id = old.id)
     or exists (select 1 from public.vendor_orders vo where vo.brand_id = old.id) then
    raise exception 'Brands linked to products or vendor orders cannot be deleted. Suspend the brand instead.';
  end if;
  return old;
end;
$$;

drop trigger if exists trg_brands_prevent_delete_with_records on public.brands;
create trigger trg_brands_prevent_delete_with_records
  before delete on public.brands
  for each row
  execute function public.prevent_delete_brand_with_records();

-- Also ensure Admins can upload Homepage hero/editorial images into product-media/cms/*
drop policy if exists "Admins manage cms media" on storage.objects;
create policy "Admins manage cms media"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'product-media' and public.is_admin())
  with check (bucket_id = 'product-media' and public.is_admin());
