-- OriginArc Step 5 Migration: Brand Partner Products, Images, Variants, Inventory,
-- Product Submission Reviews, Brand Profile Change Requests, and Public Media Storage.

-- 1. Extend brands table safely for Brand Profile & Studio Settings (without duplicating table)
alter table public.brands
  add column if not exists contact_name text,
  add column if not exists business_email text,
  add column if not exists phone text,
  add column if not exists default_dispatch_time text,
  add column if not exists default_packaging_details text,
  add column if not exists notification_email_enabled boolean not null default true;

update public.brands b
   set contact_name = coalesce(b.contact_name, ba.contact_name),
       business_email = coalesce(b.business_email, ba.business_email),
       phone = coalesce(b.phone, ba.phone)
  from public.brand_applications ba
 where b.application_id = ba.id
   and (b.contact_name is null or b.business_email is null or b.phone is null);

-- Helper: return the approved brand ID owned by auth.uid() (NULL if customer, admin, or unapproved)
create or replace function public.get_my_approved_brand_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id
  from public.brands
  where owner_id = auth.uid()
    and status = 'approved'
  limit 1;
$$;

-- Helper: compute stock status label from available quantity & threshold
create or replace function public.compute_stock_status(p_qty integer, p_threshold integer default 5)
returns text
language sql
immutable
as $$
  select case
    when coalesce(p_qty, 0) <= 0 then 'Out of Stock'
    when coalesce(p_qty, 0) <= greatest(coalesce(p_threshold, 5), 1) then 'Low Stock'
    else 'In Stock'
  end;
$$;

-- 2. Products Table
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,

  -- A. Basic Information
  name text not null,
  slug text not null unique,
  short_description text not null default '',
  detailed_description text not null default '',
  sku text not null,
  product_category text not null,
  gender_category text not null check (gender_category in ('Women', 'Men', 'Unisex')),

  -- C. Pricing (stored numerically in INR)
  selling_price_inr numeric(12, 2) not null check (selling_price_inr >= 0),
  original_price_inr numeric(12, 2) check (original_price_inr is null or original_price_inr >= 0),
  tax_info text,
  currency text not null default 'INR' check (currency = 'INR'),

  -- D. Inventory Summary
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  has_variants boolean not null default false,
  size_options text[] not null default '{}',
  color_options text[] not null default '{}',
  stock_status text not null default 'In Stock' check (
    stock_status in ('In Stock', 'Low Stock', 'Out of Stock')
  ),

  -- E. Product Details
  material_composition text,
  fabric_type text,
  product_weight text,
  care_instructions text,
  country_of_origin text,
  manufacturing_details text,
  packaging_details text,

  -- F. Sustainability Information
  sustainable_materials text,
  circularity_details text,
  ethical_production text,
  certifications_claimed text,
  end_of_life_instructions text,

  -- G. Shipping Information
  package_dimensions text,
  dispatch_time text,
  shipping_info text,

  -- Approval Workflow & Integrity Flags
  status text not null default 'Draft' check (
    status in (
      'Draft',
      'Pending Approval',
      'Published',
      'Rejected',
      'Changes Requested',
      'Out of Stock'
    )
  ),
  is_approved boolean not null default false,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  rejection_reason text,
  admin_feedback text,

  -- Pending changes submitted on an already-Published product (requires admin approval)
  pending_revision jsonb,
  revision_status text not null default 'None' check (
    revision_status in ('None', 'Pending Approval', 'Changes Requested', 'Rejected')
  ),

  -- Archiving / Order Linkage Protection
  has_orders boolean not null default false,
  archived_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_brand_status
  on public.products(brand_id, status)
  where archived_at is null;

create index if not exists idx_products_public_published
  on public.products(product_category, gender_category, created_at desc)
  where status = 'Published' and is_approved = true and archived_at is null;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row
  execute function public.set_updated_at();

-- Prevent brand owners from approving/publishing their own products or altering admin review columns
create or replace function public.enforce_product_approval_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Always keep computed stock_status synchronized when quantity is updated
  new.stock_status := public.compute_stock_status(new.stock_quantity, new.low_stock_threshold);

  if current_setting('originarc.internal_product_review', true) = 'true' or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status not in ('Draft', 'Pending Approval') or new.is_approved = true then
      raise exception 'Brands can only create Draft or Pending Approval products.';
    end if;
    new.approved_by := null;
    new.approved_at := null;
    new.rejection_reason := null;
    new.admin_feedback := null;
    new.pending_revision := null;
    new.revision_status := 'None';
    return new;
  end if;

  -- UPDATE by brand owner
  if new.brand_id is distinct from old.brand_id or new.created_by is distinct from old.created_by then
    raise exception 'Product ownership cannot be reassigned.';
  end if;

  if new.is_approved is distinct from old.is_approved
     or new.approved_by is distinct from old.approved_by
     or new.approved_at is distinct from old.approved_at
     or new.rejection_reason is distinct from old.rejection_reason
     or new.admin_feedback is distinct from old.admin_feedback then
    raise exception 'Only OriginArc administrators can modify product approval fields.';
  end if;

  -- Never allow a previously unapproved product to jump directly to Published or Out of Stock
  if not old.is_approved and new.status in ('Published', 'Out of Stock') then
    raise exception 'Products must be approved by an OriginArc administrator before publication.';
  end if;

  -- Do not allow brands to force Rejected or Changes Requested manually
  if new.status is distinct from old.status and new.status in ('Rejected', 'Changes Requested') then
    raise exception 'Only administrators can set Rejected or Changes Requested statuses.';
  end if;

  -- Prevent hard-hiding/archiving abuse vs order-linked archive check
  if old.has_orders and new.archived_at is null and old.archived_at is not null then
    raise exception 'Archived order-linked products cannot be restored directly.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_products_enforce_approval on public.products;
create trigger trg_products_enforce_approval
  before insert or update on public.products
  for each row
  execute function public.enforce_product_approval_rules();

-- Prevent permanent deletion of products associated with existing orders
create or replace function public.prevent_delete_order_linked_product()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.has_orders then
    raise exception 'Products linked to existing orders cannot be permanently deleted. Archive the product instead.';
  end if;
  return old;
end;
$$;

drop trigger if exists trg_products_prevent_delete_with_orders on public.products;
create trigger trg_products_prevent_delete_with_orders
  before delete on public.products
  for each row
  execute function public.prevent_delete_order_linked_product();

alter table public.products enable row level security;

drop policy if exists "Public can view approved published products" on public.products;
create policy "Public can view approved published products"
  on public.products
  for select
  to anon, authenticated
  using (
    (status = 'Published' and is_approved = true and archived_at is null)
    or brand_id = public.get_my_approved_brand_id()
    or public.is_admin()
  );

drop policy if exists "Approved brands can insert own products" on public.products;
create policy "Approved brands can insert own products"
  on public.products
  for insert
  to authenticated
  with check (
    brand_id = public.get_my_approved_brand_id()
    and created_by = auth.uid()
    and status in ('Draft', 'Pending Approval')
    and is_approved = false
  );

drop policy if exists "Approved brands can update own products" on public.products;
create policy "Approved brands can update own products"
  on public.products
  for update
  to authenticated
  using (brand_id = public.get_my_approved_brand_id())
  with check (brand_id = public.get_my_approved_brand_id());

drop policy if exists "Approved brands can delete unlinked own products" on public.products;
create policy "Approved brands can delete unlinked own products"
  on public.products
  for delete
  to authenticated
  using (brand_id = public.get_my_approved_brand_id() and has_orders = false);

drop policy if exists "Admins manage all products" on public.products;
create policy "Admins manage all products"
  on public.products
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 3. Product Images Table
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  brand_id uuid not null references public.brands(id) on delete cascade,
  storage_path text not null,
  public_url text not null,
  image_role text not null default 'additional' check (
    image_role in ('main', 'front', 'back', 'detail', 'material', 'additional')
  ),
  alt_text text not null default '',
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product_order
  on public.product_images(product_id, display_order asc);

alter table public.product_images enable row level security;

drop policy if exists "Public can view images of published products" on public.product_images;
create policy "Public can view images of published products"
  on public.product_images
  for select
  to anon, authenticated
  using (
    brand_id = public.get_my_approved_brand_id()
    or public.is_admin()
    or exists (
      select 1
      from public.products p
      where p.id = product_id
        and p.status = 'Published'
        and p.is_approved = true
        and p.archived_at is null
    )
  );

drop policy if exists "Approved brands manage own product images" on public.product_images;
create policy "Approved brands manage own product images"
  on public.product_images
  for all
  to authenticated
  using (
    brand_id = public.get_my_approved_brand_id()
    and exists (
      select 1 from public.products p
      where p.id = product_id and p.brand_id = public.get_my_approved_brand_id()
    )
  )
  with check (
    brand_id = public.get_my_approved_brand_id()
    and exists (
      select 1 from public.products p
      where p.id = product_id and p.brand_id = public.get_my_approved_brand_id()
    )
  );

drop policy if exists "Admins manage all product images" on public.product_images;
create policy "Admins manage all product images"
  on public.product_images
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Product Variants Table
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  brand_id uuid not null references public.brands(id) on delete cascade,
  sku text not null,
  size text,
  color text,
  price_override_inr numeric(12, 2) check (price_override_inr is null or price_override_inr >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  stock_status text not null default 'In Stock' check (
    stock_status in ('In Stock', 'Low Stock', 'Out of Stock')
  ),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_product_variants_product
  on public.product_variants(product_id);

create index if not exists idx_product_variants_brand
  on public.product_variants(brand_id);

drop trigger if exists trg_product_variants_updated_at on public.product_variants;
create trigger trg_product_variants_updated_at
  before update on public.product_variants
  for each row
  execute function public.set_updated_at();

alter table public.product_variants enable row level security;

drop policy if exists "Public can view variants of published products" on public.product_variants;
create policy "Public can view variants of published products"
  on public.product_variants
  for select
  to anon, authenticated
  using (
    brand_id = public.get_my_approved_brand_id()
    or public.is_admin()
    or exists (
      select 1
      from public.products p
      where p.id = product_id
        and p.status = 'Published'
        and p.is_approved = true
        and p.archived_at is null
    )
  );

drop policy if exists "Approved brands manage own product variants" on public.product_variants;
create policy "Approved brands manage own product variants"
  on public.product_variants
  for all
  to authenticated
  using (
    brand_id = public.get_my_approved_brand_id()
    and exists (
      select 1 from public.products p
      where p.id = product_id and p.brand_id = public.get_my_approved_brand_id()
    )
  )
  with check (
    brand_id = public.get_my_approved_brand_id()
    and exists (
      select 1 from public.products p
      where p.id = product_id and p.brand_id = public.get_my_approved_brand_id()
    )
  );

drop policy if exists "Admins manage all product variants" on public.product_variants;
create policy "Admins manage all product variants"
  on public.product_variants
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5. Inventory Table
create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete cascade,
  brand_id uuid not null references public.brands(id) on delete cascade,
  sku text not null,
  quantity_available integer not null default 0 check (quantity_available >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  stock_status text not null default 'In Stock' check (
    stock_status in ('In Stock', 'Low Stock', 'Out of Stock')
  ),
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_inventory_variant_unique
  on public.inventory(variant_id)
  where variant_id is not null;

create unique index if not exists idx_inventory_product_default_unique
  on public.inventory(product_id)
  where variant_id is null;

create index if not exists idx_inventory_brand on public.inventory(brand_id);

drop trigger if exists trg_inventory_updated_at on public.inventory;
create trigger trg_inventory_updated_at
  before update on public.inventory
  for each row
  execute function public.set_updated_at();

create or replace function public.sync_inventory_stock_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.stock_status := public.compute_stock_status(new.quantity_available, new.low_stock_threshold);
  return new;
end;
$$;

drop trigger if exists trg_inventory_sync_status on public.inventory;
create trigger trg_inventory_sync_status
  before insert or update on public.inventory
  for each row
  execute function public.sync_inventory_stock_status();

alter table public.inventory enable row level security;

drop policy if exists "Brands and admins view inventory" on public.inventory;
create policy "Brands and admins view inventory"
  on public.inventory
  for select
  to authenticated
  using (brand_id = public.get_my_approved_brand_id() or public.is_admin());

drop policy if exists "Approved brands manage own inventory" on public.inventory;
create policy "Approved brands manage own inventory"
  on public.inventory
  for all
  to authenticated
  using (brand_id = public.get_my_approved_brand_id())
  with check (brand_id = public.get_my_approved_brand_id());

drop policy if exists "Admins manage all inventory" on public.inventory;
create policy "Admins manage all inventory"
  on public.inventory
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Product Submissions & Admin Review Audit Table
create table if not exists public.product_submissions (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  brand_id uuid not null references public.brands(id) on delete cascade,
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  submission_type text not null default 'initial_submission' check (
    submission_type in ('initial_submission', 'resubmission', 'revision_update')
  ),
  status text not null default 'Pending Approval' check (
    status in ('Pending Approval', 'Approved', 'Rejected', 'Changes Requested')
  ),
  snapshot jsonb not null default '{}'::jsonb,
  admin_feedback text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_product_submissions_product
  on public.product_submissions(product_id, created_at desc);

create index if not exists idx_product_submissions_brand_status
  on public.product_submissions(brand_id, status);

drop trigger if exists trg_product_submissions_updated_at on public.product_submissions;
create trigger trg_product_submissions_updated_at
  before update on public.product_submissions
  for each row
  execute function public.set_updated_at();

alter table public.product_submissions enable row level security;

drop policy if exists "Brands view own product submissions" on public.product_submissions;
create policy "Brands view own product submissions"
  on public.product_submissions
  for select
  to authenticated
  using (brand_id = public.get_my_approved_brand_id() or public.is_admin());

drop policy if exists "Approved brands can insert pending submissions" on public.product_submissions;
create policy "Approved brands can insert pending submissions"
  on public.product_submissions
  for insert
  to authenticated
  with check (
    brand_id = public.get_my_approved_brand_id()
    and submitted_by = auth.uid()
    and status = 'Pending Approval'
    and reviewed_by is null
    and reviewed_at is null
  );

drop policy if exists "Admins manage product submissions" on public.product_submissions;
create policy "Admins manage product submissions"
  on public.product_submissions
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 7. Server-side RPC for Owner/Admin Product Approval & Revision Reviews
create or replace function public.review_product_submission(
  p_product_id uuid,
  p_action text,
  p_feedback text default null
)
returns public.products
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid := auth.uid();
  v_product public.products;
  v_clean_feedback text := nullif(trim(coalesce(p_feedback, '')), '');
  v_rev jsonb;
begin
  if v_admin_id is null or not public.is_admin() then
    raise exception 'Forbidden: OriginArc owner/admin privileges are required.';
  end if;

  select *
    into v_product
    from public.products
   where id = p_product_id
   for update;

  if not found then
    raise exception 'Product not found.';
  end if;

  perform set_config('originarc.internal_product_review', 'true', true);

  if p_action = 'approve' then
    v_rev := v_product.pending_revision;

    if v_rev is not null and v_product.revision_status = 'Pending Approval' then
      update public.products
         set name = coalesce(v_rev ->> 'name', name),
             short_description = coalesce(v_rev ->> 'short_description', short_description),
             detailed_description = coalesce(v_rev ->> 'detailed_description', detailed_description),
             sku = coalesce(v_rev ->> 'sku', sku),
             product_category = coalesce(v_rev ->> 'product_category', product_category),
             gender_category = coalesce(v_rev ->> 'gender_category', gender_category),
             selling_price_inr = coalesce((v_rev ->> 'selling_price_inr')::numeric, selling_price_inr),
             original_price_inr = case
               when v_rev ? 'original_price_inr' and v_rev ->> 'original_price_inr' is not null
                 then (v_rev ->> 'original_price_inr')::numeric
               when v_rev ? 'original_price_inr'
                 then null
               else original_price_inr
             end,
             tax_info = case when v_rev ? 'tax_info' then v_rev ->> 'tax_info' else tax_info end,
             material_composition = coalesce(v_rev ->> 'material_composition', material_composition),
             fabric_type = coalesce(v_rev ->> 'fabric_type', fabric_type),
             product_weight = coalesce(v_rev ->> 'product_weight', product_weight),
             care_instructions = coalesce(v_rev ->> 'care_instructions', care_instructions),
             country_of_origin = coalesce(v_rev ->> 'country_of_origin', country_of_origin),
             manufacturing_details = coalesce(v_rev ->> 'manufacturing_details', manufacturing_details),
             packaging_details = coalesce(v_rev ->> 'packaging_details', packaging_details),
             sustainable_materials = coalesce(v_rev ->> 'sustainable_materials', sustainable_materials),
             circularity_details = coalesce(v_rev ->> 'circularity_details', circularity_details),
             ethical_production = coalesce(v_rev ->> 'ethical_production', ethical_production),
             certifications_claimed = case
               when v_rev ? 'certifications_claimed' then v_rev ->> 'certifications_claimed'
               else certifications_claimed
             end,
             end_of_life_instructions = coalesce(v_rev ->> 'end_of_life_instructions', end_of_life_instructions),
             package_dimensions = coalesce(v_rev ->> 'package_dimensions', package_dimensions),
             dispatch_time = coalesce(v_rev ->> 'dispatch_time', dispatch_time),
             shipping_info = coalesce(v_rev ->> 'shipping_info', shipping_info),
             pending_revision = null,
             revision_status = 'None',
             status = case when stock_quantity <= 0 then 'Out of Stock' else 'Published' end,
             is_approved = true,
             approved_by = v_admin_id,
             approved_at = now(),
             rejection_reason = null,
             admin_feedback = coalesce(v_clean_feedback, 'Revision approved and published.')
       where id = p_product_id
      returning * into v_product;
    else
      update public.products
         set status = case when stock_quantity <= 0 then 'Out of Stock' else 'Published' end,
             is_approved = true,
             approved_by = v_admin_id,
             approved_at = now(),
             rejection_reason = null,
             pending_revision = null,
             revision_status = 'None',
             admin_feedback = coalesce(v_clean_feedback, 'Approved for OriginArc public catalog.')
       where id = p_product_id
      returning * into v_product;
    end if;

    update public.product_submissions
       set status = 'Approved',
           admin_feedback = coalesce(v_clean_feedback, 'Approved for publication.'),
           reviewed_by = v_admin_id,
           reviewed_at = now()
     where product_id = p_product_id
       and status = 'Pending Approval';

  elsif p_action = 'reject' then
    if v_clean_feedback is null then
      raise exception 'A rejection reason is required.';
    end if;

    if v_product.is_approved and v_product.revision_status = 'Pending Approval' then
      update public.products
         set revision_status = 'Rejected',
             admin_feedback = v_clean_feedback
       where id = p_product_id
      returning * into v_product;
    else
      update public.products
         set status = 'Rejected',
             is_approved = false,
             rejection_reason = v_clean_feedback,
             admin_feedback = v_clean_feedback
       where id = p_product_id
      returning * into v_product;
    end if;

    update public.product_submissions
       set status = 'Rejected',
           admin_feedback = v_clean_feedback,
           reviewed_by = v_admin_id,
           reviewed_at = now()
     where product_id = p_product_id
       and status = 'Pending Approval';

  elsif p_action = 'request_changes' then
    if v_clean_feedback is null then
      raise exception 'Feedback describing required changes is mandatory.';
    end if;

    if v_product.is_approved and v_product.revision_status = 'Pending Approval' then
      update public.products
         set revision_status = 'Changes Requested',
             admin_feedback = v_clean_feedback
       where id = p_product_id
      returning * into v_product;
    else
      update public.products
         set status = 'Changes Requested',
             admin_feedback = v_clean_feedback
       where id = p_product_id
      returning * into v_product;
    end if;

    update public.product_submissions
       set status = 'Changes Requested',
           admin_feedback = v_clean_feedback,
           reviewed_by = v_admin_id,
           reviewed_at = now()
     where product_id = p_product_id
       and status = 'Pending Approval';

  else
    perform set_config('originarc.internal_product_review', 'false', true);
    raise exception 'Unsupported product review action: %', p_action;
  end if;

  perform set_config('originarc.internal_product_review', 'false', true);
  return v_product;
end;
$$;

-- 8. Brand Profile Change Requests (important identity / verification updates require owner approval)
create table if not exists public.brand_profile_change_requests (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  requested_changes jsonb not null,
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Rejected')),
  admin_notes text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_brand_profile_changes_brand
  on public.brand_profile_change_requests(brand_id, created_at desc);

drop trigger if exists trg_brand_profile_change_requests_updated_at on public.brand_profile_change_requests;
create trigger trg_brand_profile_change_requests_updated_at
  before update on public.brand_profile_change_requests
  for each row
  execute function public.set_updated_at();

alter table public.brand_profile_change_requests enable row level security;

drop policy if exists "Brands and admins view brand change requests" on public.brand_profile_change_requests;
create policy "Brands and admins view brand change requests"
  on public.brand_profile_change_requests
  for select
  to authenticated
  using (brand_id = public.get_my_approved_brand_id() or public.is_admin());

drop policy if exists "Approved brands submit profile change requests" on public.brand_profile_change_requests;
create policy "Approved brands submit profile change requests"
  on public.brand_profile_change_requests
  for insert
  to authenticated
  with check (
    brand_id = public.get_my_approved_brand_id()
    and submitted_by = auth.uid()
    and status = 'Pending'
    and reviewed_by is null
    and reviewed_at is null
  );

drop policy if exists "Admins update brand profile change requests" on public.brand_profile_change_requests;
create policy "Admins update brand profile change requests"
  on public.brand_profile_change_requests
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.review_brand_profile_change_request(
  p_request_id uuid,
  p_action text,
  p_notes text default null
)
returns public.brand_profile_change_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid := auth.uid();
  v_req public.brand_profile_change_requests;
  v_clean_notes text := nullif(trim(coalesce(p_notes, '')), '');
  v_changes jsonb;
begin
  if v_admin_id is null or not public.is_admin() then
    raise exception 'Forbidden: OriginArc owner/admin privileges are required.';
  end if;

  select *
    into v_req
    from public.brand_profile_change_requests
   where id = p_request_id
   for update;

  if not found then
    raise exception 'Brand profile change request not found.';
  end if;

  if p_action = 'approve' then
    v_changes := v_req.requested_changes;
    update public.brands
       set name = coalesce(v_changes ->> 'name', name),
           description = coalesce(v_changes ->> 'description', description),
           website_url = case when v_changes ? 'website_url' then v_changes ->> 'website_url' else website_url end,
           instagram_handle = case when v_changes ? 'instagram_handle' then v_changes ->> 'instagram_handle' else instagram_handle end,
           origin_country = coalesce(v_changes ->> 'origin_country', origin_country),
           city = coalesce(v_changes ->> 'city', city),
           logo_url = coalesce(v_changes ->> 'logo_url', logo_url),
           contact_name = coalesce(v_changes ->> 'contact_name', contact_name),
           business_email = coalesce(v_changes ->> 'business_email', business_email),
           phone = coalesce(v_changes ->> 'phone', phone),
           materials_summary = coalesce(v_changes ->> 'materials_summary', materials_summary),
           sustainability_summary = coalesce(v_changes ->> 'sustainability_summary', sustainability_summary)
     where id = v_req.brand_id;

    update public.brand_profile_change_requests
       set status = 'Approved',
           admin_notes = coalesce(v_clean_notes, 'Approved and applied to brand profile.'),
           reviewed_by = v_admin_id,
           reviewed_at = now()
     where id = p_request_id
    returning * into v_req;

  elsif p_action = 'reject' then
    update public.brand_profile_change_requests
       set status = 'Rejected',
           admin_notes = coalesce(v_clean_notes, 'Requested changes declined.'),
           reviewed_by = v_admin_id,
           reviewed_at = now()
     where id = p_request_id
    returning * into v_req;

  else
    raise exception 'Unsupported change request action: %', p_action;
  end if;

  return v_req;
end;
$$;

-- 9. Public Storage Bucket for Approved Brand Product Images & Verified Brand Logos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-media',
  'product-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Public read access for product media" on storage.objects;
create policy "Public read access for product media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'product-media');

drop policy if exists "Approved brands upload own product media" on storage.objects;
create policy "Approved brands upload own product media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'product-media'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.get_my_approved_brand_id() is not null
  );

drop policy if exists "Approved brands update own product media" on storage.objects;
create policy "Approved brands update own product media"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'product-media'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.get_my_approved_brand_id() is not null
  );

drop policy if exists "Approved brands delete own product media" on storage.objects;
create policy "Approved brands delete own product media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'product-media'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.get_my_approved_brand_id() is not null
  );
