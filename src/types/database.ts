import type { BrandStatus, UserRole } from './auth';

/**
 * Planned Supabase PostgreSQL tables for OriginArc.
 * Migrations and RLS policies will be authored in Step 2.
 */
export type PlannedDatabaseTable =
  | 'profiles'
  | 'brand_applications'
  | 'brands'
  | 'products'
  | 'product_images'
  | 'product_variants'
  | 'certifications'
  | 'categories'
  | 'carts'
  | 'cart_items'
  | 'orders'
  | 'vendor_orders'
  | 'order_items'
  | 'payments'
  | 'shipments'
  | 'wishlists'
  | 'product_reviews'
  | 'change_requests'
  | 'notifications'
  | 'audit_logs';

export type ApprovalStatus = 'draft' | 'pending_review' | 'approved' | 'rejected' | 'archived';

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface BrandApplicationRow {
  id: string;
  applicant_id: string;
  brand_name: string;
  website_url: string | null;
  country: string;
  material_focus: string;
  sustainability_summary: string;
  status: 'pending' | 'under_review' | 'approved' | 'rejected';
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  created_at: string;
}

export interface BrandRow {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  tagline: string | null;
  story: string | null;
  origin_country: string | null;
  logo_url: string | null;
  banner_url: string | null;
  status: BrandStatus;
  created_at: string;
  updated_at: string;
}

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  description: string | null;
  sort_order: number;
}

export interface CertificationRow {
  id: string;
  code: string;
  name: string;
  issuing_body: string;
  description: string | null;
  icon_url: string | null;
}

export interface ProductRow {
  id: string;
  brand_id: string;
  category_id: string | null;
  title: string;
  slug: string;
  description: string | null;
  material_composition: string | null;
  circularity_notes: string | null;
  base_price_cents: number;
  currency: string;
  approval_status: ApprovalStatus;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductImageRow {
  id: string;
  product_id: string;
  storage_path: string;
  alt_text: string;
  display_order: number;
}

export interface ProductVariantRow {
  id: string;
  product_id: string;
  sku: string;
  size: string | null;
  color: string | null;
  price_cents: number;
  stock_quantity: number;
  is_active: boolean;
}

export interface CartRow {
  id: string;
  customer_id: string;
  created_at: string;
  updated_at: string;
}

export interface CartItemRow {
  id: string;
  cart_id: string;
  variant_id: string;
  quantity: number;
  added_at: string;
}

export interface OrderRow {
  id: string;
  order_number: string;
  customer_id: string;
  subtotal_cents: number;
  shipping_cents: number;
  tax_cents: number;
  total_cents: number;
  currency: string;
  status: 'pending' | 'paid' | 'processing' | 'fulfilled' | 'cancelled' | 'refunded';
  created_at: string;
}

export interface VendorOrderRow {
  id: string;
  order_id: string;
  brand_id: string;
  subtotal_cents: number;
  fulfillment_status: 'pending' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
  created_at: string;
}

export interface OrderItemRow {
  id: string;
  vendor_order_id: string;
  product_id: string;
  variant_id: string;
  product_title: string;
  variant_label: string;
  unit_price_cents: number;
  quantity: number;
}

export interface PaymentRow {
  id: string;
  order_id: string;
  provider: string;
  provider_reference: string | null;
  amount_cents: number;
  currency: string;
  status: 'pending' | 'authorized' | 'captured' | 'failed' | 'refunded';
  created_at: string;
}

export interface ShipmentRow {
  id: string;
  vendor_order_id: string;
  carrier: string | null;
  tracking_number: string | null;
  status: 'label_created' | 'in_transit' | 'delivered' | 'exception';
  shipped_at: string | null;
  delivered_at: string | null;
}

export interface WishlistRow {
  id: string;
  customer_id: string;
  product_id: string;
  created_at: string;
}

export interface ProductReviewRow {
  id: string;
  product_id: string;
  customer_id: string;
  rating: number;
  comment: string | null;
  is_verified_purchase: boolean;
  created_at: string;
}

export interface ChangeRequestRow {
  id: string;
  brand_id: string;
  entity_type: 'product' | 'brand_profile' | 'circularity_claim';
  entity_id: string;
  payload: Record<string, unknown>;
  status: 'pending' | 'approved' | 'rejected';
  reviewed_by: string | null;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  recipient_id: string;
  title: string;
  body: string;
  is_read: boolean;
  action_url: string | null;
  created_at: string;
}

export interface AuditLogRow {
  id: string;
  actor_id: string | null;
  action: string;
  target_table: PlannedDatabaseTable;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface TableSchemaInfo {
  name: PlannedDatabaseTable;
  domain: 'Identity' | 'Marketplace' | 'Commerce' | 'Governance';
  purpose: string;
}
