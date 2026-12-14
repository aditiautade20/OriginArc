# Supabase Migrations

## Step 3 (Applied / Ready to Run)
- `0001_customer_auth_and_profiles.sql` — Creates `public.profiles`, `handle_new_user()` trigger forcing `role = 'customer'`, `prevent_profile_role_escalation()` trigger, and owner-only RLS policies.
- `0002_customer_addresses_and_wishlists.sql` — Creates `public.customer_addresses` (default country `India`, single-default trigger) and `public.customer_wishlist_items` with owner-only RLS policies.

## Step 4 (Brand Partner Onboarding & Owner Governance)
- `0003_brand_applications_and_approval.sql` — Creates `public.brand_applications`, `public.brands`, `public.brand_application_audit_logs`, `public.review_brand_application` server-side `SECURITY DEFINER` approval/rejection/info-request RPC, and private `brand-application-docs` Storage bucket policies.

## Step 5 (Brand Partner Dashboard, Products, Inventory & Revisions)
- `0004_brand_products_inventory_and_changes.sql` — Extends `public.brands` with contact and studio fulfillment defaults; creates `public.products`, `public.product_images`, `public.product_variants`, `public.inventory`, `public.product_submissions`, and `public.brand_profile_change_requests`; adds strict RLS policies, non-admin approval tamper-prevention triggers, order-linked archive protection, server-side `review_product_submission` and `review_brand_profile_change_request` RPCs, and the `product-media` public Storage bucket for approved brands.

## Step 6 (Owner / Admin Governance, Multi-Brand Orders & Platform Configuration)
- `0005_admin_governance_orders_categories_and_cms.sql` — Extends `public.profiles` (`account_status` + admin governance RLS), creates `public.admin_audit_logs`, `public.marketplace_categories` (seeded with initial Gender & Product Type taxonomy), `public.orders`, `public.vendor_orders`, `public.order_items`, `public.payments`, `public.homepage_sections`, `public.impact_records`, `public.platform_settings`, server-side `admin_manage_brand` + `log_admin_action` RPCs, and governance audit triggers.

## Remaining Marketplace Features (Future Steps)
- Customer checkout flow, Razorpay webhook settlement integration, and email delivery pipelines.
