-- OriginArc Step 4 Migration: Brand Partner Applications, Brands, Audit Logs & Server-Side Approval
-- Applies strict RLS, private Storage policies, and server-side SECURITY DEFINER approval logic.

-- Helper: check if current authenticated user is an OriginArc platform owner/admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Update profile role escalation guard so internal SECURITY DEFINER approval RPC
-- can promote an approved applicant to role = 'brand', while blocking all direct client changes.
create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('originarc.internal_role_update', true) = 'true' then
    return new;
  end if;

  if auth.role() = 'authenticated' and new.role is distinct from old.role then
    raise exception 'Role modification is not permitted from client sessions.';
  end if;
  return new;
end;
$$;

-- 1. Brand Applications Table
create table if not exists public.brand_applications (
  id uuid primary key default gen_random_uuid(),
  application_ref text not null unique default (
    'OA-BR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
  ),
  applicant_user_id uuid not null references public.profiles(id) on delete cascade,

  -- Brand Information
  brand_name text not null,
  brand_slug text not null,
  logo_path text,
  website_url text,
  instagram_handle text,
  year_established integer,
  brand_description text not null,
  brand_category text not null,
  country text not null,
  city text not null,

  -- Contact Information
  contact_name text not null,
  business_email text not null,
  phone text not null,
  designation text not null,

  -- Product & Sustainability Information
  product_categories text[] not null default '{}',
  materials_used text not null,
  manufacturing_process text not null,
  sustainability_practices text not null,
  ethical_sourcing text not null,
  certifications_claimed text,
  waste_management text not null,
  end_of_life_approach text not null,

  -- Additional Information & Uploaded Document Paths (private Storage bucket)
  catalogue_pdf_path text,
  certificate_paths text[] not null default '{}',
  additional_message text,

  -- Governance & Review State
  status text not null default 'Pending' check (
    status in (
      'Pending',
      'Under Review',
      'Approved',
      'Rejected',
      'More Information Required'
    )
  ),
  rejection_reason text,
  info_requested_message text,
  admin_feedback text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_brand_applications_applicant
  on public.brand_applications(applicant_user_id);

create index if not exists idx_brand_applications_status
  on public.brand_applications(status);

-- Prevent duplicate active or already-approved applications for the same business email
create unique index if not exists idx_brand_applications_active_email
  on public.brand_applications (lower(business_email))
  where status in ('Pending', 'Under Review', 'More Information Required', 'Approved');

drop trigger if exists trg_brand_applications_updated_at on public.brand_applications;
create trigger trg_brand_applications_updated_at
  before update on public.brand_applications
  for each row
  execute function public.set_updated_at();

alter table public.brand_applications enable row level security;

drop policy if exists "Applicants can view own brand applications" on public.brand_applications;
create policy "Applicants can view own brand applications"
  on public.brand_applications
  for select
  to authenticated
  using (applicant_user_id = auth.uid() or public.is_admin());

drop policy if exists "Authenticated applicants can submit pending applications" on public.brand_applications;
create policy "Authenticated applicants can submit pending applications"
  on public.brand_applications
  for insert
  to authenticated
  with check (
    applicant_user_id = auth.uid()
    and status = 'Pending'
    and reviewed_by is null
    and reviewed_at is null
  );

drop policy if exists "Admins can update brand applications" on public.brand_applications;
create policy "Admins can update brand applications"
  on public.brand_applications
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 2. Approved Brands Table
create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  application_id uuid unique references public.brand_applications(id) on delete set null,
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  name text not null,
  slug text not null unique,
  tagline text,
  description text,
  category text,
  origin_country text,
  city text,
  website_url text,
  instagram_handle text,
  year_established integer,
  logo_url text,
  materials_summary text,
  sustainability_summary text,
  status text not null default 'approved' check (
    status in ('pending', 'approved', 'suspended', 'rejected')
  ),
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_brands_status on public.brands(status);
create index if not exists idx_brands_slug on public.brands(slug);

drop trigger if exists trg_brands_updated_at on public.brands;
create trigger trg_brands_updated_at
  before update on public.brands
  for each row
  execute function public.set_updated_at();

-- Prevent non-admin brand owners from altering status, owner_id, or approval fields
create or replace function public.prevent_brand_status_tampering()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('originarc.internal_role_update', true) = 'true' or public.is_admin() then
    return new;
  end if;

  if new.status is distinct from old.status
     or new.owner_id is distinct from old.owner_id
     or new.approved_by is distinct from old.approved_by
     or new.approved_at is distinct from old.approved_at then
    raise exception 'Only platform administrators can change brand approval status.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_brands_prevent_status_tampering on public.brands;
create trigger trg_brands_prevent_status_tampering
  before update on public.brands
  for each row
  execute function public.prevent_brand_status_tampering();

alter table public.brands enable row level security;

drop policy if exists "Public can view approved brands" on public.brands;
create policy "Public can view approved brands"
  on public.brands
  for select
  to anon, authenticated
  using (status = 'approved' or owner_id = auth.uid() or public.is_admin());

drop policy if exists "Approved brand owners can update own profile" on public.brands;
create policy "Approved brand owners can update own profile"
  on public.brands
  for update
  to authenticated
  using (owner_id = auth.uid() and status = 'approved')
  with check (owner_id = auth.uid() and status = 'approved');

drop policy if exists "Admins manage all brands" on public.brands;
create policy "Admins manage all brands"
  on public.brands
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 3. Brand Application Audit Logs
create table if not exists public.brand_application_audit_logs (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.brand_applications(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete cascade,
  action text not null check (
    action in (
      'submitted',
      'marked_under_review',
      'requested_more_info',
      'approved',
      'rejected'
    )
  ),
  previous_status text,
  new_status text not null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_brand_app_audit_application
  on public.brand_application_audit_logs(application_id, created_at desc);

alter table public.brand_application_audit_logs enable row level security;

drop policy if exists "Admins and owning applicants can read application audit logs" on public.brand_application_audit_logs;
create policy "Admins and owning applicants can read application audit logs"
  on public.brand_application_audit_logs
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.brand_applications ba
      where ba.id = application_id
        and ba.applicant_user_id = auth.uid()
    )
  );

drop policy if exists "Applicants can log submission event" on public.brand_application_audit_logs;
create policy "Applicants can log submission event"
  on public.brand_application_audit_logs
  for insert
  to authenticated
  with check (
    actor_id = auth.uid()
    and action = 'submitted'
    and new_status = 'Pending'
    and exists (
      select 1
      from public.brand_applications ba
      where ba.id = application_id
        and ba.applicant_user_id = auth.uid()
    )
  );

-- 4. Server-side RPC for Owner/Admin Review Actions
create or replace function public.review_brand_application(
  p_application_id uuid,
  p_action text,
  p_notes text default null
)
returns public.brand_applications
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid := auth.uid();
  v_app public.brand_applications;
  v_prev_status text;
  v_next_status text;
  v_audit_action text;
  v_clean_notes text := nullif(trim(coalesce(p_notes, '')), '');
  v_slug_candidate text;
begin
  if v_admin_id is null or not public.is_admin() then
    raise exception 'Forbidden: OriginArc owner/admin privileges are required.';
  end if;

  select *
    into v_app
    from public.brand_applications
   where id = p_application_id
   for update;

  if not found then
    raise exception 'Brand application not found.';
  end if;

  v_prev_status := v_app.status;

  if p_action = 'mark_under_review' then
    v_next_status := 'Under Review';
    v_audit_action := 'marked_under_review';

    update public.brand_applications
       set status = v_next_status,
           reviewed_by = v_admin_id,
           reviewed_at = now()
     where id = p_application_id
    returning * into v_app;

  elsif p_action = 'request_more_info' then
    if v_clean_notes is null then
      raise exception 'A message is required when requesting additional information.';
    end if;

    v_next_status := 'More Information Required';
    v_audit_action := 'requested_more_info';

    update public.brand_applications
       set status = v_next_status,
           info_requested_message = v_clean_notes,
           admin_feedback = v_clean_notes,
           reviewed_by = v_admin_id,
           reviewed_at = now()
     where id = p_application_id
    returning * into v_app;

  elsif p_action = 'reject' then
    if v_clean_notes is null then
      raise exception 'A rejection reason is required.';
    end if;

    v_next_status := 'Rejected';
    v_audit_action := 'rejected';

    update public.brand_applications
       set status = v_next_status,
           rejection_reason = v_clean_notes,
           admin_feedback = v_clean_notes,
           reviewed_by = v_admin_id,
           reviewed_at = now()
     where id = p_application_id
    returning * into v_app;

  elsif p_action = 'approve' then
    v_next_status := 'Approved';
    v_audit_action := 'approved';

    update public.brand_applications
       set status = v_next_status,
           admin_feedback = coalesce(v_clean_notes, 'Approved for OriginArc Brand Partner onboarding.'),
           reviewed_by = v_admin_id,
           reviewed_at = now()
     where id = p_application_id
    returning * into v_app;

    -- Build a unique slug for the brand storefront
    v_slug_candidate := trim(both '-' from regexp_replace(lower(v_app.brand_name), '[^a-z0-9]+', '-', 'g'));
    if v_slug_candidate = '' then
      v_slug_candidate := 'brand';
    end if;
    if exists (select 1 from public.brands where slug = v_slug_candidate and owner_id <> v_app.applicant_user_id) then
      v_slug_candidate := v_slug_candidate || '-' || lower(substr(replace(v_app.id::text, '-', ''), 1, 5));
    end if;

    -- Securely elevate applicant profile role to 'brand' inside server-side transaction
    perform set_config('originarc.internal_role_update', 'true', true);

    update public.profiles
       set role = 'brand'
     where id = v_app.applicant_user_id;

    insert into public.brands (
      application_id,
      owner_id,
      name,
      slug,
      description,
      category,
      origin_country,
      city,
      website_url,
      instagram_handle,
      year_established,
      logo_url,
      materials_summary,
      sustainability_summary,
      status,
      approved_by,
      approved_at
    )
    values (
      v_app.id,
      v_app.applicant_user_id,
      v_app.brand_name,
      v_slug_candidate,
      v_app.brand_description,
      v_app.brand_category,
      v_app.country,
      v_app.city,
      v_app.website_url,
      v_app.instagram_handle,
      v_app.year_established,
      v_app.logo_path,
      v_app.materials_used,
      v_app.sustainability_practices,
      'approved',
      v_admin_id,
      now()
    )
    on conflict (owner_id) do update
      set application_id = excluded.application_id,
          name = excluded.name,
          description = excluded.description,
          category = excluded.category,
          origin_country = excluded.origin_country,
          city = excluded.city,
          website_url = excluded.website_url,
          instagram_handle = excluded.instagram_handle,
          year_established = excluded.year_established,
          logo_url = coalesce(excluded.logo_url, public.brands.logo_url),
          materials_summary = excluded.materials_summary,
          sustainability_summary = excluded.sustainability_summary,
          status = 'approved',
          approved_by = excluded.approved_by,
          approved_at = excluded.approved_at;

    perform set_config('originarc.internal_role_update', 'false', true);
  else
    raise exception 'Unsupported review action: %', p_action;
  end if;

  insert into public.brand_application_audit_logs (
    application_id,
    actor_id,
    action,
    previous_status,
    new_status,
    notes
  )
  values (
    v_app.id,
    v_admin_id,
    v_audit_action,
    v_prev_status,
    v_next_status,
    v_clean_notes
  );

  return v_app;
end;
$$;

-- 5. Private Storage Bucket for Brand Application Documents (Logo, Catalogue PDF, Certificates)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'brand-application-docs',
  'brand-application-docs',
  false,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 10485760,
      allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];

drop policy if exists "Applicants upload own brand application documents" on storage.objects;
create policy "Applicants upload own brand application documents"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'brand-application-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Authorized users view brand application documents" on storage.objects;
create policy "Authorized users view brand application documents"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'brand-application-docs'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );
