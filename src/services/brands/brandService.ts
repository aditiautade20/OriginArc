import type { BrandRow } from '@/types';
import { requireSupabaseClient } from '@/services/supabase/client';

/**
 * Brand onboarding & storefront service boundary.
 * Step 2 will connect these queries to `brands` and `brand_applications`.
 */
export const brandService = {
  async listApprovedBrands(): Promise<BrandRow[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('brands')
      .select('*')
      .eq('status', 'approved')
      .order('name', { ascending: true });

    if (error) {
      throw error;
    }
    return (data ?? []) as BrandRow[];
  },

  async getApprovedBrandBySlug(slug: string): Promise<BrandRow | null> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('brands')
      .select('*')
      .eq('slug', slug)
      .eq('status', 'approved')
      .maybeSingle();

    if (error) {
      throw error;
    }
    return (data as BrandRow | null) ?? null;
  },
};
