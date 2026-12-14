import type {
  AdminAuditLogRecord,
  AdminBrandOverviewRecord,
  AdminCustomerRecord,
  AdminOrderItemRecord,
  AdminOrderRecord,
  AdminPaymentRecord,
  AdminVendorOrderRecord,
  FulfilmentStatus,
  HomepageSectionRecord,
  ImpactRecordItem,
  ImpactRecordType,
  MarketplaceCategoryKind,
  MarketplaceCategoryRecord,
  OrderOverallStatus,
  PlatformSettingsRecord,
} from '@/types';
import { getSupabaseClient, requireSupabaseClient } from '@/services/supabase/client';
import { productService, validateProductImageFile } from '@/services/products/productService';

export const adminService = {
  async logAction(params: {
    actionType: string;
    targetTable: string;
    targetId?: string | null;
    targetLabel?: string | null;
    details?: Record<string, unknown>;
  }): Promise<void> {
    const client = getSupabaseClient();
    if (!client) return;

    await client.rpc('log_admin_action', {
      p_action_type: params.actionType,
      p_target_table: params.targetTable,
      p_target_id: params.targetId ?? null,
      p_target_label: params.targetLabel ?? null,
      p_details: params.details ?? {},
    });
  },

  // 1. BRAND MANAGEMENT
  async listAllBrandsForAdmin(): Promise<AdminBrandOverviewRecord[]> {
    const client = requireSupabaseClient();
    const [brandsRes, productsRes, vendorOrdersRes, appsRes] = await Promise.all([
      client.from('brands').select('*').order('created_at', { ascending: false }),
      client.from('products').select('id, brand_id').is('archived_at', null),
      client.from('vendor_orders').select('id, brand_id'),
      client
        .from('brand_applications')
        .select('id, application_ref, certifications_claimed, created_at'),
    ]);

    if (brandsRes.error) throw brandsRes.error;

    const productCounts = new Map<string, number>();
    for (const row of (productsRes.data ?? []) as Array<{ brand_id: string }>) {
      productCounts.set(row.brand_id, (productCounts.get(row.brand_id) ?? 0) + 1);
    }

    const orderCounts = new Map<string, number>();
    if (!vendorOrdersRes.error) {
      for (const row of (vendorOrdersRes.data ?? []) as Array<{ brand_id: string }>) {
        orderCounts.set(row.brand_id, (orderCounts.get(row.brand_id) ?? 0) + 1);
      }
    }

    const appMap = new Map<
      string,
      { application_ref: string; certifications_claimed: string | null; created_at: string }
    >();
    if (!appsRes.error) {
      for (const row of (appsRes.data ?? []) as Array<{
        id: string;
        application_ref: string;
        certifications_claimed: string | null;
        created_at: string;
      }>) {
        appMap.set(row.id, row);
      }
    }

    return ((brandsRes.data ?? []) as Array<Record<string, unknown>>).map((row) => {
      const app = row.application_id ? appMap.get(String(row.application_id)) : undefined;
      return {
        id: String(row.id),
        applicationId: row.application_id ? String(row.application_id) : null,
        ownerId: String(row.owner_id),
        name: String(row.name),
        slug: String(row.slug),
        description: (row.description as string | null) ?? null,
        category: (row.category as string | null) ?? null,
        originCountry: (row.origin_country as string | null) ?? null,
        city: (row.city as string | null) ?? null,
        websiteUrl: (row.website_url as string | null) ?? null,
        instagramHandle: (row.instagram_handle as string | null) ?? null,
        yearEstablished:
          row.year_established === null || row.year_established === undefined
            ? null
            : Number(row.year_established),
        logoUrl: (row.logo_url as string | null) ?? null,
        materialsSummary: (row.materials_summary as string | null) ?? null,
        sustainabilitySummary: (row.sustainability_summary as string | null) ?? null,
        contactName: (row.contact_name as string | null) ?? null,
        businessEmail: (row.business_email as string | null) ?? null,
        phone: (row.phone as string | null) ?? null,
        certificationsClaimed: app?.certifications_claimed ?? null,
        applicationDate: app?.created_at ?? null,
        applicationRef: app?.application_ref ?? null,
        status: row.status as AdminBrandOverviewRecord['status'],
        productCount: productCounts.get(String(row.id)) ?? 0,
        orderCount: orderCounts.get(String(row.id)) ?? 0,
        approvedAt: (row.approved_at as string | null) ?? null,
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
      };
    });
  },

  async manageBrandStatus(
    brandId: string,
    status: 'approved' | 'suspended' | 'rejected',
    notes?: string,
  ): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client.rpc('admin_manage_brand', {
      p_brand_id: brandId,
      p_status: status,
      p_notes: notes?.trim() || null,
    });
    if (error) throw error;
  },

  async updateBrandByAdmin(
    brandId: string,
    updates: {
      name: string;
      category: string;
      city: string;
      originCountry: string;
      websiteUrl: string;
      instagramHandle: string;
      description: string;
      contactName: string;
      businessEmail: string;
      phone: string;
      sustainabilitySummary: string;
    },
  ): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client
      .from('brands')
      .update({
        name: updates.name.trim(),
        category: updates.category.trim() || null,
        city: updates.city.trim() || null,
        origin_country: updates.originCountry.trim() || null,
        website_url: updates.websiteUrl.trim() || null,
        instagram_handle: updates.instagramHandle.trim() || null,
        description: updates.description.trim() || null,
        contact_name: updates.contactName.trim() || null,
        business_email: updates.businessEmail.trim() || null,
        phone: updates.phone.trim() || null,
        sustainability_summary: updates.sustainabilitySummary.trim() || null,
      })
      .eq('id', brandId);

    if (error) throw error;

    await this.logAction({
      actionType: 'brand_edited_by_admin',
      targetTable: 'brands',
      targetId: brandId,
      targetLabel: updates.name.trim(),
      details: { city: updates.city, country: updates.originCountry },
    });
  },

  // 2. ALL PRODUCTS MANAGEMENT (ADMIN OVERRIDES)
  async adminUpdateProduct(
    productId: string,
    updates: {
      name: string;
      productCategory: string;
      genderCategory: 'Women' | 'Men' | 'Unisex';
      sellingPriceInr: number;
      shortDescription: string;
    },
  ): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client
      .from('products')
      .update({
        name: updates.name.trim(),
        product_category: updates.productCategory,
        gender_category: updates.genderCategory,
        selling_price_inr: Number(updates.sellingPriceInr),
        short_description: updates.shortDescription.trim(),
      })
      .eq('id', productId);

    if (error) throw error;
  },

  async adminSetProductStatus(
    productId: string,
    action: 'unpublish' | 'archive',
  ): Promise<void> {
    const client = requireSupabaseClient();
    const payload =
      action === 'archive'
        ? { archived_at: new Date().toISOString(), status: 'Draft' }
        : { status: 'Draft' };

    const { error } = await client.from('products').update(payload).eq('id', productId);
    if (error) throw error;
  },

  // 3. CUSTOMER MANAGEMENT
  async listCustomersForAdmin(): Promise<AdminCustomerRecord[]> {
    const client = requireSupabaseClient();
    const [profilesRes, ordersRes] = await Promise.all([
      client
        .from('profiles')
        .select('id, full_name, email, phone, role, account_status, created_at')
        .eq('role', 'customer')
        .order('created_at', { ascending: false }),
      client.from('orders').select('customer_id, total_inr'),
    ]);

    if (profilesRes.error) throw profilesRes.error;

    const stats = new Map<string, { count: number; spent: number }>();
    if (!ordersRes.error) {
      for (const ord of (ordersRes.data ?? []) as Array<{
        customer_id: string;
        total_inr: number | string;
      }>) {
        const prev = stats.get(ord.customer_id) ?? { count: 0, spent: 0 };
        prev.count += 1;
        prev.spent += Number(ord.total_inr) || 0;
        stats.set(ord.customer_id, prev);
      }
    }

    return ((profilesRes.data ?? []) as Array<Record<string, unknown>>).map((row) => {
      const s = stats.get(String(row.id)) ?? { count: 0, spent: 0 };
      return {
        id: String(row.id),
        fullName: (row.full_name as string | null) ?? null,
        email: String(row.email),
        phone: (row.phone as string | null) ?? null,
        role: row.role as AdminCustomerRecord['role'],
        accountStatus: (row.account_status as 'active' | 'suspended') ?? 'active',
        createdAt: String(row.created_at),
        orderCount: s.count,
        totalSpentInr: s.spent,
      };
    });
  },

  async setCustomerAccountStatus(
    customerId: string,
    customerEmail: string,
    accountStatus: 'active' | 'suspended',
  ): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client
      .from('profiles')
      .update({ account_status: accountStatus })
      .eq('id', customerId);

    if (error) throw error;

    await this.logAction({
      actionType:
        accountStatus === 'suspended' ? 'customer_suspended' : 'customer_reactivated',
      targetTable: 'profiles',
      targetId: customerId,
      targetLabel: customerEmail,
      details: { account_status: accountStatus },
    });
  },

  async listCustomerOrdersForAdmin(customerId: string): Promise<AdminOrderRecord[]> {
    const all = await this.listAllOrdersForAdmin();
    return all.filter((o) => o.customerId === customerId);
  },

  // 4. MULTI-BRAND ORDER MANAGEMENT
  async listAllOrdersForAdmin(): Promise<AdminOrderRecord[]> {
    const client = requireSupabaseClient();
    const [ordersRes, vendorOrdersRes, orderItemsRes, profilesRes] = await Promise.all([
      client.from('orders').select('*').order('placed_at', { ascending: false }),
      client
        .from('vendor_orders')
        .select('*, brands(name)')
        .order('created_at', { ascending: true }),
      client.from('order_items').select('*, brands(name)'),
      client.from('profiles').select('id, full_name, email'),
    ]);

    if (ordersRes.error) throw ordersRes.error;

    const profileMap = new Map<string, { fullName: string | null; email: string }>();
    for (const p of (profilesRes.data ?? []) as Array<{
      id: string;
      full_name: string | null;
      email: string;
    }>) {
      profileMap.set(p.id, { fullName: p.full_name, email: p.email });
    }

    const itemsByVendorOrder = new Map<string, AdminOrderItemRecord[]>();
    for (const row of (orderItemsRes.data ?? []) as Array<Record<string, unknown>>) {
      const brandRel = Array.isArray(row.brands)
        ? (row.brands[0] as { name?: string } | undefined)
        : (row.brands as { name?: string } | null);
      const item: AdminOrderItemRecord = {
        id: String(row.id),
        orderId: String(row.order_id),
        vendorOrderId: String(row.vendor_order_id),
        productId: row.product_id ? String(row.product_id) : null,
        brandId: String(row.brand_id),
        brandName: brandRel?.name,
        productName: String(row.product_name),
        sku: String(row.sku),
        size: (row.size as string | null) ?? null,
        color: (row.color as string | null) ?? null,
        quantity: Number(row.quantity),
        unitPriceInr: Number(row.unit_price_inr),
        lineTotalInr: Number(row.line_total_inr),
      };
      const arr = itemsByVendorOrder.get(item.vendorOrderId) ?? [];
      arr.push(item);
      itemsByVendorOrder.set(item.vendorOrderId, arr);
    }

    const vendorOrdersByParent = new Map<string, AdminVendorOrderRecord[]>();
    for (const row of (vendorOrdersRes.data ?? []) as Array<Record<string, unknown>>) {
      const brandRel = Array.isArray(row.brands)
        ? (row.brands[0] as { name?: string } | undefined)
        : (row.brands as { name?: string } | null);
      const voId = String(row.id);
      const vo: AdminVendorOrderRecord = {
        id: voId,
        vendorOrderNumber: String(row.vendor_order_number),
        parentOrderId: String(row.parent_order_id),
        brandId: String(row.brand_id),
        brandName: brandRel?.name ?? 'Partner Brand',
        fulfilmentStatus: row.fulfilment_status as FulfilmentStatus,
        subtotalInr: Number(row.subtotal_inr),
        commissionRatePct: Number(row.commission_rate_pct),
        platformCommissionInr: Number(row.platform_commission_inr),
        brandPayoutDueInr: Number(row.brand_payout_due_inr),
        payoutStatus: row.payout_status as AdminVendorOrderRecord['payoutStatus'],
        carrierName: (row.carrier_name as string | null) ?? null,
        trackingNumber: (row.tracking_number as string | null) ?? null,
        createdAt: String(row.created_at),
        items: itemsByVendorOrder.get(voId) ?? [],
      };
      const arr = vendorOrdersByParent.get(vo.parentOrderId) ?? [];
      arr.push(vo);
      vendorOrdersByParent.set(vo.parentOrderId, arr);
    }

    return ((ordersRes.data ?? []) as Array<Record<string, unknown>>).map((row) => {
      const id = String(row.id);
      const cust = profileMap.get(String(row.customer_id));
      const vos = vendorOrdersByParent.get(id) ?? [];
      const itemsCount = vos.reduce(
        (sum, vo) => sum + vo.items.reduce((s, i) => s + i.quantity, 0),
        0,
      );

      return {
        id,
        orderNumber: String(row.order_number),
        customerId: String(row.customer_id),
        customerName: cust?.fullName ?? null,
        customerEmail: cust?.email ?? 'Customer',
        status: row.status as OrderOverallStatus,
        paymentStatus: row.payment_status as AdminOrderRecord['paymentStatus'],
        fulfilmentStatus: row.fulfilment_status as FulfilmentStatus,
        currency: 'INR',
        subtotalInr: Number(row.subtotal_inr),
        discountInr: Number(row.discount_inr),
        shippingInr: Number(row.shipping_inr),
        totalInr: Number(row.total_inr),
        shippingAddress: (row.shipping_address as Record<string, string | undefined>) ?? {},
        customerNotes: (row.customer_notes as string | null) ?? null,
        placedAt: String(row.placed_at),
        createdAt: String(row.created_at),
        vendorOrders: vos,
        itemsCount,
      };
    });
  },

  async updateOrderStatusByAdmin(params: {
    orderId: string;
    orderNumber: string;
    status: OrderOverallStatus;
    fulfilmentStatus: FulfilmentStatus;
  }): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client
      .from('orders')
      .update({
        status: params.status,
        fulfilment_status: params.fulfilmentStatus,
      })
      .eq('id', params.orderId);

    if (error) throw error;

    await this.logAction({
      actionType: 'order_status_updated',
      targetTable: 'orders',
      targetId: params.orderId,
      targetLabel: params.orderNumber,
      details: {
        status: params.status,
        fulfilment_status: params.fulfilmentStatus,
      },
    });
  },

  async updateVendorOrderFulfilment(params: {
    vendorOrderId: string;
    vendorOrderNumber: string;
    fulfilmentStatus: FulfilmentStatus;
    carrierName?: string;
    trackingNumber?: string;
  }): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client
      .from('vendor_orders')
      .update({
        fulfilment_status: params.fulfilmentStatus,
        carrier_name: params.carrierName?.trim() || null,
        tracking_number: params.trackingNumber?.trim() || null,
      })
      .eq('id', params.vendorOrderId);

    if (error) throw error;

    await this.logAction({
      actionType: 'vendor_order_updated',
      targetTable: 'vendor_orders',
      targetId: params.vendorOrderId,
      targetLabel: params.vendorOrderNumber,
      details: {
        fulfilment_status: params.fulfilmentStatus,
        carrier_name: params.carrierName,
        tracking_number: params.trackingNumber,
      },
    });
  },

  // 5. PAYMENTS & PAYOUTS
  async listPaymentsForAdmin(): Promise<AdminPaymentRecord[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('payments')
      .select('*, orders(order_number)')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return ((data ?? []) as Array<Record<string, unknown>>).map((row) => {
      const ordRel = Array.isArray(row.orders)
        ? (row.orders[0] as { order_number?: string } | undefined)
        : (row.orders as { order_number?: string } | null);
      return {
        id: String(row.id),
        orderId: String(row.order_id),
        orderNumber: ordRel?.order_number,
        provider: String(row.provider),
        providerPaymentId: (row.provider_payment_id as string | null) ?? null,
        providerOrderId: (row.provider_order_id as string | null) ?? null,
        amountInr: Number(row.amount_inr),
        currency: 'INR',
        status: row.status as AdminPaymentRecord['status'],
        verifiedAt: (row.verified_at as string | null) ?? null,
        createdAt: String(row.created_at),
      };
    });
  },

  // 6. CATEGORIES MANAGEMENT
  async listCategories(includeArchived = false): Promise<MarketplaceCategoryRecord[]> {
    const client = getSupabaseClient();
    if (!client) return [];

    let query = client
      .from('marketplace_categories')
      .select('*')
      .order('sort_order', { ascending: true });

    if (!includeArchived) {
      query = query.is('archived_at', null);
    }

    const { data, error } = await query;
    if (error || !data) return [];

    return (data as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      name: String(row.name),
      slug: String(row.slug),
      kind: row.kind as MarketplaceCategoryKind,
      description: (row.description as string | null) ?? null,
      isVisible: Boolean(row.is_visible),
      sortOrder: Number(row.sort_order),
      archivedAt: (row.archived_at as string | null) ?? null,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    }));
  },

  async saveCategory(input: {
    id?: string;
    name: string;
    slug: string;
    kind: MarketplaceCategoryKind;
    description: string;
    isVisible: boolean;
    sortOrder: number;
  }): Promise<void> {
    const client = requireSupabaseClient();
    const payload = {
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
      kind: input.kind,
      description: input.description.trim() || null,
      is_visible: input.isVisible,
      sort_order: Number(input.sortOrder) || 0,
    };

    if (input.id) {
      const { error } = await client
        .from('marketplace_categories')
        .update(payload)
        .eq('id', input.id);
      if (error) throw error;
      await this.logAction({
        actionType: 'category_updated',
        targetTable: 'marketplace_categories',
        targetId: input.id,
        targetLabel: payload.name,
        details: payload,
      });
    } else {
      const { data, error } = await client
        .from('marketplace_categories')
        .insert(payload)
        .select('id')
        .single();
      if (error) throw error;
      await this.logAction({
        actionType: 'category_created',
        targetTable: 'marketplace_categories',
        targetId: String(data.id),
        targetLabel: payload.name,
        details: payload,
      });
    }
  },

  async archiveOrRestoreCategory(id: string, name: string, archive: boolean): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client
      .from('marketplace_categories')
      .update({ archived_at: archive ? new Date().toISOString() : null })
      .eq('id', id);
    if (error) throw error;
    await this.logAction({
      actionType: archive ? 'category_archived' : 'category_restored',
      targetTable: 'marketplace_categories',
      targetId: id,
      targetLabel: name,
    });
  },

  async deleteCategory(id: string, name: string): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client.from('marketplace_categories').delete().eq('id', id);
    if (error) throw error;
    await this.logAction({
      actionType: 'category_deleted',
      targetTable: 'marketplace_categories',
      targetId: id,
      targetLabel: name,
    });
  },

  // 7. HOMEPAGE CMS
  async listHomepageSections(): Promise<HomepageSectionRecord[]> {
    const client = getSupabaseClient();
    if (!client) return [];

    const { data, error } = await client
      .from('homepage_sections')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error || !data) return [];

    return (data as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      sectionKey: String(row.section_key),
      title: String(row.title),
      sortOrder: Number(row.sort_order),
      isEnabled: Boolean(row.is_enabled),
      content: (row.content as Record<string, unknown>) ?? {},
      updatedAt: String(row.updated_at),
    }));
  },

  async saveHomepageSection(
    section: HomepageSectionRecord,
    userId: string,
  ): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client
      .from('homepage_sections')
      .update({
        title: section.title.trim(),
        sort_order: Number(section.sortOrder) || 0,
        is_enabled: section.isEnabled,
        content: section.content,
        updated_by: userId,
      })
      .eq('id', section.id);

    if (error) throw error;

    await this.logAction({
      actionType: 'homepage_section_updated',
      targetTable: 'homepage_sections',
      targetId: section.id,
      targetLabel: section.sectionKey,
      details: { is_enabled: section.isEnabled, sort_order: section.sortOrder },
    });
  },

  async uploadCmsImage(userId: string, file: File): Promise<string> {
    const validation = validateProductImageFile(file);
    if (validation) throw new Error(validation);

    const client = requireSupabaseClient();
    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
    const path = `cms/${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await client.storage.from('product-media').upload(path, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: false,
    });
    if (error) throw error;

    const { data } = client.storage.from('product-media').getPublicUrl(path);
    return data.publicUrl;
  },

  // 8. IMPACT & SUSTAINABILITY REGISTRY
  async listImpactRecords(publishedOnly = false): Promise<ImpactRecordItem[]> {
    const client = getSupabaseClient();
    if (!client) return [];

    let query = client
      .from('impact_records')
      .select('*')
      .order('sort_order', { ascending: true });
    if (publishedOnly) {
      query = query.eq('is_published', true);
    }

    const { data, error } = await query;
    if (error || !data) return [];

    return (data as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      recordType: row.record_type as ImpactRecordType,
      title: String(row.title),
      summary: String(row.summary),
      sourceName: String(row.source_name),
      sourceUrl: (row.source_url as string | null) ?? null,
      supportingEvidence: String(row.supporting_evidence),
      isPublished: Boolean(row.is_published),
      sortOrder: Number(row.sort_order),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    }));
  },

  async saveImpactRecord(
    input: Omit<ImpactRecordItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    userId: string,
  ): Promise<void> {
    const client = requireSupabaseClient();
    const payload = {
      record_type: input.recordType,
      title: input.title.trim(),
      summary: input.summary.trim(),
      source_name: input.sourceName.trim(),
      source_url: input.sourceUrl?.trim() || null,
      supporting_evidence: input.supportingEvidence.trim(),
      is_published: input.isPublished,
      sort_order: Number(input.sortOrder) || 0,
      updated_by: userId,
    };

    if (input.id) {
      const { error } = await client
        .from('impact_records')
        .update(payload)
        .eq('id', input.id);
      if (error) throw error;
    } else {
      const { error } = await client.from('impact_records').insert(payload);
      if (error) throw error;
    }

    await this.logAction({
      actionType: 'impact_record_saved',
      targetTable: 'impact_records',
      targetId: input.id ?? null,
      targetLabel: payload.title,
      details: { record_type: payload.record_type, is_published: payload.is_published },
    });
  },

  async deleteImpactRecord(id: string, title: string): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client.from('impact_records').delete().eq('id', id);
    if (error) throw error;
    await this.logAction({
      actionType: 'impact_record_deleted',
      targetTable: 'impact_records',
      targetId: id,
      targetLabel: title,
    });
  },

  // 9. PLATFORM SETTINGS
  async getPlatformSettings(): Promise<PlatformSettingsRecord | null> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('platform_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: Number(data.id),
      marketplaceName: String(data.marketplace_name),
      contactEmail: String(data.contact_email),
      contactPhone: String(data.contact_phone),
      defaultCurrency: 'INR',
      commissionRatePct: Number(data.commission_rate_pct),
      requireBrandApproval: Boolean(data.require_brand_approval),
      requireProductApproval: Boolean(data.require_product_approval),
      allowGuestBrowse: Boolean(data.allow_guest_browse),
      orderNotificationsEnabled: Boolean(data.order_notifications_enabled),
      razorpayIntegrated: Boolean(data.razorpay_integrated),
      updatedAt: String(data.updated_at),
    };
  },

  async updatePlatformSettings(
    settings: PlatformSettingsRecord,
    userId: string,
  ): Promise<void> {
    const client = requireSupabaseClient();
    const { error } = await client
      .from('platform_settings')
      .update({
        marketplace_name: settings.marketplaceName.trim(),
        contact_email: settings.contactEmail.trim(),
        contact_phone: settings.contactPhone.trim(),
        default_currency: 'INR',
        commission_rate_pct: Number(settings.commissionRatePct),
        require_brand_approval: settings.requireBrandApproval,
        require_product_approval: settings.requireProductApproval,
        allow_guest_browse: settings.allowGuestBrowse,
        order_notifications_enabled: settings.orderNotificationsEnabled,
        updated_by: userId,
      })
      .eq('id', 1);

    if (error) throw error;

    await this.logAction({
      actionType: 'platform_settings_updated',
      targetTable: 'platform_settings',
      targetId: '1',
      targetLabel: settings.marketplaceName.trim(),
      details: {
        commission_rate_pct: settings.commissionRatePct,
        require_brand_approval: settings.requireBrandApproval,
        require_product_approval: settings.requireProductApproval,
      },
    });
  },

  // 10. AUDIT LOGS
  async listAuditLogs(limit = 100): Promise<AdminAuditLogRecord[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('admin_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;

    return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      actorId: row.actor_id ? String(row.actor_id) : null,
      actionType: String(row.action_type),
      targetTable: String(row.target_table),
      targetId: row.target_id ? String(row.target_id) : null,
      targetLabel: row.target_label ? String(row.target_label) : null,
      details: (row.details as Record<string, unknown>) ?? {},
      createdAt: String(row.created_at),
    }));
  },

  // Export helper delegating directly to productService
  listAllProducts: productService.listProductsForAdmin,
};
