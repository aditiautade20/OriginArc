# OriginArc

> A curated marketplace bringing together verified circular, organic and agricultural-waste fashion brands on one transparent platform.

OriginArc is a multi-vendor circular fashion e-commerce platform designed around three strictly separated portals:

1. **Customer Portal (Public Storefront)** — Browse verified brands, agricultural-waste materials, impact disclosures, and owner-approved garments, with direct checkout through OriginArc.
2. **Brand Partner Portal (`/brand/*`)** — Protected workspace restricted to approved sustainable fashion brands for product submissions, inventory, vendor order fulfillment, circularity profiles, and change requests.
3. **Owner / Admin Portal (`/admin/*`)** — Protected governance console for reviewing brand applications, approving products prior to public listing, managing categories, auditing orders/payments, and maintaining audit logs.

---

## Step 1 Scope (Implemented vs. Placeholders)

### Implemented in Step 1
- **Tech Stack**: React 19, Vite, TypeScript (strict mode), Tailwind CSS, React Router, Lucide React, and `@supabase/supabase-js`.
- **OriginArc Design System**:
  - Colors: Warm Alabaster (`#F8F6F1`), Deep Forest (`#243328`), Terracotta (`#C46D4E`), Soft Sand (`#EAE4D7`), plus neutral borders and muted tones.
  - Typography: `Cormorant Garamond` (editorial headings) and `Plus Jakarta Sans` (body/UI).
  - Replaceable `OriginArcLogo` component (`src/components/common/OriginArcLogo.tsx`) using a temporary text-based wordmark until the official logo is uploaded.
- **Three Distinct Responsive Layouts**:
  - `PublicLayout` (editorial header, responsive mobile drawer, search & shopping bag modal placeholders, footer)
  - `BrandDashboardLayout` (studio left sidebar, brand identity header, notification modal placeholder, responsive drawer)
  - `AdminDashboardLayout` (Deep Forest governance sidebar, admin account header, notification modal placeholder, responsive drawer)
- **Complete Route Architecture & Protection**:
  - All Public, Auth, Brand Partner (9 routes), and Owner Admin (13 routes) wired via `AppRouter.tsx` and guarded by `ProtectedRoute.tsx`.
  - Real `AuthContext` wired to Supabase Auth (no fake authentication, no hardcoded permissions, no fake database connections).
- **Database Schema Contracts**:
  - TypeScript interfaces for all 20 planned PostgreSQL tables in `src/types/database.ts`.
  - Migration & Edge Function roadmap documentation in `supabase/migrations/README.md` and `supabase/functions/README.md`.

### Placeholders Reserved for Step 2+
- Supabase PostgreSQL migrations, Row Level Security (RLS) policies, and Storage buckets.
- Customer account routes (`src/pages/customer/`), live catalog filtering, cart persistence, and Stripe/payment checkout.
- Brand onboarding application form submission (`brand_applications`) and product media uploads.
- Admin approval workflows (`brand_applications`, `products`, `change_requests`) and audit logging.

---

## Project Architecture

```text
src/
  assets/
    banners/          # Homepage & editorial banners
    brands/           # Partner brand logos
    certifications/   # Sustainability certification badges
    materials/        # Agricultural-waste & fiber close-ups
    products/         # Curated product photography
  components/
    cards/            # EditorialCard, MetricCard
    common/           # OriginArcLogo, Button, ButtonLink, Badge, SectionHeading
    feedback/         # AlertBanner, EmptyState, PageLoader
    forms/            # Accessible FormField
    layout/           # PageContainer, PortalPageShell
    modals/           # Native <dialog> ModalDialog
    navigation/       # PublicHeader, PublicFooter, MobileDrawer, DashboardSidebar, DashboardTopBar
  constants/          # Brand tokens, route constants, nav groups, planned table list
  contexts/           # AuthContext, ToastContext
  hooks/              # useAuth, useDialog, useDocumentTitle
  layouts/            # PublicLayout, BrandDashboardLayout, AdminDashboardLayout
  pages/
    admin/            # 13 Owner/Admin placeholder pages
    auth/             # LoginPage, RegisterPage, UnauthorizedPage
    brand/            # 9 Brand Partner placeholder pages
    customer/         # Reserved customer account module
    public/           # HomePage + 8 public marketplace & editorial routes + 404
  routes/             # AppRouter, ProtectedRoute
  services/
    auth/             # Supabase Auth & profile queries
    brands/           # Brand query boundary
    orders/           # Customer & vendor order query boundary
    products/         # Product catalog query boundary
    supabase/         # Safe browser client initialization (no service-role keys)
  styles/             # tokens.css, global.css
  types/              # Auth, navigation, and 20 planned DB table types
  utils/              # cn, env validation, formatting helpers
supabase/
  migrations/         # Step 2 SQL migration target
  functions/          # Step 2 Edge Functions target
```

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and supply your Supabase project values:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

> **Security Note**: Never commit `.env.local` and never place a Supabase `service_role` key in any frontend `VITE_*` variable.

### 3. Run the Development Server
```bash
npm run dev
```

### 4. Verify TypeScript, Linting & Production Build
```bash
npm run typecheck
npm run lint
npm run build
```

---

## Connecting Supabase (Step 2 Preparation)

1. Create a Supabase project in the Supabase Dashboard.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env.local`.
3. `src/services/supabase/client.ts` will automatically initialize the browser client once valid environment values are present.
4. Author SQL migrations and RLS policies in `supabase/migrations/` for the 20 planned tables (`profiles`, `brand_applications`, `brands`, `products`, `product_images`, `product_variants`, `certifications`, `categories`, `carts`, `cart_items`, `orders`, `vendor_orders`, `order_items`, `payments`, `shipments`, `wishlists`, `product_reviews`, `change_requests`, `notifications`, `audit_logs`).
