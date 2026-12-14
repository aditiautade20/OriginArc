import type {
  CustomerAddress,
  CustomerAddressInput,
  CustomerOrderSummary,
} from '@/types';
import { requireSupabaseClient } from '@/services/supabase/client';

interface AddressRow {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  house_flat: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pin_code: string;
  country: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

function mapAddressRow(row: AddressRow): CustomerAddress {
  return {
    id: row.id,
    userId: row.user_id,
    fullName: row.full_name,
    phone: row.phone,
    houseFlat: row.house_flat,
    street: row.street,
    area: row.area,
    city: row.city,
    state: row.state,
    pinCode: row.pin_code,
    country: row.country,
    isDefault: row.is_default,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const customerService = {
  async listAddresses(userId: string): Promise<CustomerAddress[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('customer_addresses')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return ((data ?? []) as AddressRow[]).map(mapAddressRow);
  },

  async createAddress(
    userId: string,
    input: CustomerAddressInput,
  ): Promise<CustomerAddress> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('customer_addresses')
      .insert({
        user_id: userId,
        full_name: input.fullName.trim(),
        phone: input.phone.trim(),
        house_flat: input.houseFlat.trim(),
        street: input.street.trim(),
        area: input.area.trim(),
        city: input.city.trim(),
        state: input.state.trim(),
        pin_code: input.pinCode.trim(),
        country: input.country.trim() || 'India',
        is_default: input.isDefault,
      })
      .select('*')
      .single();

    if (error) {
      throw error;
    }

    return mapAddressRow(data as AddressRow);
  },

  async updateAddress(
    userId: string,
    addressId: string,
    input: CustomerAddressInput,
  ): Promise<CustomerAddress> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('customer_addresses')
      .update({
        full_name: input.fullName.trim(),
        phone: input.phone.trim(),
        house_flat: input.houseFlat.trim(),
        street: input.street.trim(),
        area: input.area.trim(),
        city: input.city.trim(),
        state: input.state.trim(),
        pin_code: input.pinCode.trim(),
        country: input.country.trim() || 'India',
        is_default: input.isDefault,
      })
      .eq('id', addressId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) {
      throw error;
    }

    return mapAddressRow(data as AddressRow);
  },

  async setDefaultAddress(userId: string, addressId: string): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client
      .from('customer_addresses')
      .update({ is_default: true })
      .eq('id', addressId)
      .eq('user_id', userId);

    if (error) {
      throw error;
    }
  },

  async deleteAddress(userId: string, addressId: string): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client
      .from('customer_addresses')
      .delete()
      .eq('id', addressId)
      .eq('user_id', userId);

    if (error) {
      throw error;
    }
  },

  async listWishlistSlugs(userId: string): Promise<string[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('customer_wishlist_items')
      .select('product_slug')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return ((data ?? []) as Array<{ product_slug: string }>).map((row) => row.product_slug);
  },

  async addWishlistSlug(userId: string, productSlug: string): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client.from('customer_wishlist_items').upsert(
      {
        user_id: userId,
        product_slug: productSlug,
      },
      { onConflict: 'user_id,product_slug' },
    );

    if (error) {
      throw error;
    }
  },

  async removeWishlistSlug(userId: string, productSlug: string): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client
      .from('customer_wishlist_items')
      .delete()
      .eq('user_id', userId)
      .eq('product_slug', productSlug);

    if (error) {
      throw error;
    }
  },

  /**
   * Fetches customer orders once the Step 4/5 orders module is deployed.
   * Gracefully returns [] if the `orders` table does not exist yet.
   */
  async listCustomerOrders(userId: string): Promise<CustomerOrderSummary[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('orders')
      .select('id, order_number, created_at, total_cents, status')
      .eq('customer_id', userId)
      .order('created_at', { ascending: false });

    if (error || !data) {
      return [];
    }

    return (
      data as Array<{
        id: string;
        order_number: string;
        created_at: string;
        total_cents: number;
        status: CustomerOrderSummary['fulfilmentStatus'];
      }>
    ).map((row) => ({
      id: row.id,
      orderNumber: row.order_number,
      orderDate: row.created_at,
      productsSummary: 'Order items available in Order Details',
      totalInr: Math.round(row.total_cents / 100),
      paymentStatus: row.status === 'cancelled' ? 'refunded' : 'paid',
      fulfilmentStatus: row.status,
    }));
  },
};
