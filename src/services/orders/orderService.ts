import type { OrderRow, VendorOrderRow } from '@/types';
import { requireSupabaseClient } from '@/services/supabase/client';

/**
 * Multi-vendor order service boundary.
 * Step 2 will implement unified OriginArc customer checkout (`orders`)
 * and per-brand fulfillment splits (`vendor_orders`).
 */
export const orderService = {
  async listCustomerOrders(customerId: string): Promise<OrderRow[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('orders')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }
    return (data ?? []) as OrderRow[];
  },

  async listBrandVendorOrders(brandId: string): Promise<VendorOrderRow[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('vendor_orders')
      .select('*')
      .eq('brand_id', brandId)
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }
    return (data ?? []) as VendorOrderRow[];
  },
};
