import type { TableSchemaInfo } from '@/types';

export const PLANNED_DATABASE_TABLES: TableSchemaInfo[] = [
  { name: 'profiles', domain: 'Identity', purpose: 'Authenticated user roles and display profiles' },
  { name: 'brand_applications', domain: 'Governance', purpose: 'Prospective brand onboarding applications' },
  { name: 'brands', domain: 'Marketplace', purpose: 'Approved sustainable fashion partner profiles' },
  { name: 'products', domain: 'Marketplace', purpose: 'Brand-submitted garments pending/approved by owner' },
  { name: 'product_images', domain: 'Marketplace', purpose: 'Ordered product photography in Supabase Storage' },
  { name: 'product_variants', domain: 'Marketplace', purpose: 'SKU, size, colorway, price, and inventory count' },
  { name: 'certifications', domain: 'Marketplace', purpose: 'Verified textile and circularity standards' },
  { name: 'categories', domain: 'Marketplace', purpose: 'Editorial taxonomy and category tree' },
  { name: 'carts', domain: 'Commerce', purpose: 'Active customer shopping bags' },
  { name: 'cart_items', domain: 'Commerce', purpose: 'Selected product variants inside customer bags' },
  { name: 'orders', domain: 'Commerce', purpose: 'Unified OriginArc customer checkout orders' },
  { name: 'vendor_orders', domain: 'Commerce', purpose: 'Per-brand fulfillment splits derived from orders' },
  { name: 'order_items', domain: 'Commerce', purpose: 'Immutable line items for each vendor order' },
  { name: 'payments', domain: 'Commerce', purpose: 'Customer checkout payment records' },
  { name: 'shipments', domain: 'Commerce', purpose: 'Carrier tracking per vendor order' },
  { name: 'wishlists', domain: 'Commerce', purpose: 'Customer saved garments' },
  { name: 'product_reviews', domain: 'Marketplace', purpose: 'Verified buyer garment reviews' },
  { name: 'change_requests', domain: 'Governance', purpose: 'Post-approval brand edit requests for owner review' },
  { name: 'notifications', domain: 'Governance', purpose: 'Role-scoped platform notifications' },
  { name: 'audit_logs', domain: 'Governance', purpose: 'Immutable governance and approval audit trail' },
];
