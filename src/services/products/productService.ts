import type {
  AdminProductReviewAction,
  BrandProductRecord,
  BrandProductRevisionPayload,
  BrandProductSaveInput,
  InventoryRecord,
  ProductImageRecord,
  ProductRevisionStatus,
  ProductSubmissionRecord,
  ProductVariantRecord,
  ProductWorkflowStatus,
  StockStatus,
} from '@/types';
import { getSupabaseClient, requireSupabaseClient } from '@/services/supabase/client';

export const PRODUCT_MEDIA_BUCKET = 'product-media';
export const ALLOWED_PRODUCT_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

interface ProductDbRow {
  id: string;
  brand_id: string;
  created_by: string;
  name: string;
  slug: string;
  short_description: string;
  detailed_description: string;
  sku: string;
  product_category: string;
  gender_category: 'Women' | 'Men' | 'Unisex';
  selling_price_inr: number | string;
  original_price_inr: number | string | null;
  tax_info: string | null;
  currency: 'INR';
  stock_quantity: number;
  low_stock_threshold: number;
  has_variants: boolean;
  size_options: string[];
  color_options: string[];
  stock_status: StockStatus;
  material_composition: string | null;
  fabric_type: string | null;
  product_weight: string | null;
  care_instructions: string | null;
  country_of_origin: string | null;
  manufacturing_details: string | null;
  packaging_details: string | null;
  sustainable_materials: string | null;
  circularity_details: string | null;
  ethical_production: string | null;
  certifications_claimed: string | null;
  end_of_life_instructions: string | null;
  package_dimensions: string | null;
  dispatch_time: string | null;
  shipping_info: string | null;
  status: ProductWorkflowStatus;
  is_approved: boolean;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  admin_feedback: string | null;
  pending_revision: BrandProductRevisionPayload | null;
  revision_status: ProductRevisionStatus;
  has_orders: boolean;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  brands?: { name: string; slug: string } | Array<{ name: string; slug: string }> | null;
}

interface ProductImageDbRow {
  id: string;
  product_id: string;
  brand_id: string;
  storage_path: string;
  public_url: string;
  image_role: ProductImageRecord['imageRole'];
  alt_text: string;
  display_order: number;
  created_at: string;
}

interface ProductVariantDbRow {
  id: string;
  product_id: string;
  brand_id: string;
  sku: string;
  size: string | null;
  color: string | null;
  price_override_inr: number | string | null;
  stock_quantity: number;
  stock_status: StockStatus;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface InventoryDbRow {
  id: string;
  product_id: string;
  variant_id: string | null;
  brand_id: string;
  sku: string;
  quantity_available: number;
  low_stock_threshold: number;
  stock_status: StockStatus;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

interface ProductSubmissionDbRow {
  id: string;
  product_id: string;
  brand_id: string;
  submitted_by: string;
  submission_type: ProductSubmissionRecord['submissionType'];
  status: ProductSubmissionRecord['status'];
  snapshot: Record<string, unknown>;
  admin_feedback: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

function slugifyProductName(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const randomSuffix = Math.random().toString(36).slice(2, 7);
  return `${base || 'garment'}-${randomSuffix}`;
}

export function computeStockStatusLocal(qty: number, threshold = 5): StockStatus {
  if (qty <= 0) return 'Out of Stock';
  if (qty <= Math.max(threshold, 1)) return 'Low Stock';
  return 'In Stock';
}

function mapImageRow(row: ProductImageDbRow): ProductImageRecord {
  return {
    id: row.id,
    productId: row.product_id,
    brandId: row.brand_id,
    storagePath: row.storage_path,
    publicUrl: row.public_url,
    imageRole: row.image_role,
    altText: row.alt_text,
    displayOrder: row.display_order,
    createdAt: row.created_at,
  };
}

function mapVariantRow(row: ProductVariantDbRow): ProductVariantRecord {
  return {
    id: row.id,
    productId: row.product_id,
    brandId: row.brand_id,
    sku: row.sku,
    size: row.size,
    color: row.color,
    priceOverrideInr:
      row.price_override_inr === null ? null : Number(row.price_override_inr),
    stockQuantity: row.stock_quantity,
    stockStatus: row.stock_status,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapInventoryRow(row: InventoryDbRow): InventoryRecord {
  return {
    id: row.id,
    productId: row.product_id,
    variantId: row.variant_id,
    brandId: row.brand_id,
    sku: row.sku,
    quantityAvailable: row.quantity_available,
    lowStockThreshold: row.low_stock_threshold,
    stockStatus: row.stock_status,
    updatedBy: row.updated_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSubmissionRow(row: ProductSubmissionDbRow): ProductSubmissionRecord {
  return {
    id: row.id,
    productId: row.product_id,
    brandId: row.brand_id,
    submittedBy: row.submitted_by,
    submissionType: row.submission_type,
    status: row.status,
    snapshot: row.snapshot ?? {},
    adminFeedback: row.admin_feedback,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapProductRow(
  row: ProductDbRow,
  images: ProductImageRecord[] = [],
  variants: ProductVariantRecord[] = [],
  inventory: InventoryRecord[] = [],
  submissions: ProductSubmissionRecord[] = [],
): BrandProductRecord {
  const brandRelation = Array.isArray(row.brands) ? row.brands[0] : row.brands;

  return {
    id: row.id,
    brandId: row.brand_id,
    brandName: brandRelation?.name,
    brandSlug: brandRelation?.slug,
    createdBy: row.created_by,
    name: row.name,
    slug: row.slug,
    shortDescription: row.short_description,
    detailedDescription: row.detailed_description,
    sku: row.sku,
    productCategory: row.product_category,
    genderCategory: row.gender_category,
    sellingPriceInr: Number(row.selling_price_inr),
    originalPriceInr:
      row.original_price_inr === null ? null : Number(row.original_price_inr),
    taxInfo: row.tax_info,
    currency: row.currency,
    stockQuantity: row.stock_quantity,
    lowStockThreshold: row.low_stock_threshold,
    hasVariants: row.has_variants,
    sizeOptions: row.size_options ?? [],
    colorOptions: row.color_options ?? [],
    stockStatus: row.stock_status,
    materialComposition: row.material_composition,
    fabricType: row.fabric_type,
    productWeight: row.product_weight,
    careInstructions: row.care_instructions,
    countryOfOrigin: row.country_of_origin,
    manufacturingDetails: row.manufacturing_details,
    packagingDetails: row.packaging_details,
    sustainableMaterials: row.sustainable_materials,
    circularityDetails: row.circularity_details,
    ethicalProduction: row.ethical_production,
    certificationsClaimed: row.certifications_claimed,
    endOfLifeInstructions: row.end_of_life_instructions,
    packageDimensions: row.package_dimensions,
    dispatchTime: row.dispatch_time,
    shippingInfo: row.shipping_info,
    status: row.status,
    isApproved: row.is_approved,
    approvedBy: row.approved_by,
    approvedAt: row.approved_at,
    rejectionReason: row.rejection_reason,
    adminFeedback: row.admin_feedback,
    pendingRevision: row.pending_revision,
    revisionStatus: row.revision_status,
    hasOrders: row.has_orders,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    images,
    variants,
    inventory,
    submissions,
  };
}

async function hydrateProductRelations(
  productRows: ProductDbRow[],
  includeSubmissions = false,
): Promise<BrandProductRecord[]> {
  if (productRows.length === 0) {
    return [];
  }

  const client = requireSupabaseClient();
  const productIds = productRows.map((p) => p.id);

  const [imagesRes, variantsRes, inventoryRes, submissionsRes] = await Promise.all([
    client
      .from('product_images')
      .select('*')
      .in('product_id', productIds)
      .order('display_order', { ascending: true }),
    client
      .from('product_variants')
      .select('*')
      .in('product_id', productIds)
      .order('created_at', { ascending: true }),
    client.from('inventory').select('*').in('product_id', productIds),
    includeSubmissions
      ? client
          .from('product_submissions')
          .select('*')
          .in('product_id', productIds)
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (imagesRes.error) throw imagesRes.error;
  if (variantsRes.error) throw variantsRes.error;
  if (inventoryRes.error) throw inventoryRes.error;
  if (submissionsRes.error) throw submissionsRes.error;

  const imagesByProduct = new Map<string, ProductImageRecord[]>();
  for (const row of (imagesRes.data ?? []) as ProductImageDbRow[]) {
    const arr = imagesByProduct.get(row.product_id) ?? [];
    arr.push(mapImageRow(row));
    imagesByProduct.set(row.product_id, arr);
  }

  const variantsByProduct = new Map<string, ProductVariantRecord[]>();
  for (const row of (variantsRes.data ?? []) as ProductVariantDbRow[]) {
    const arr = variantsByProduct.get(row.product_id) ?? [];
    arr.push(mapVariantRow(row));
    variantsByProduct.set(row.product_id, arr);
  }

  const inventoryByProduct = new Map<string, InventoryRecord[]>();
  for (const row of (inventoryRes.data ?? []) as InventoryDbRow[]) {
    const arr = inventoryByProduct.get(row.product_id) ?? [];
    arr.push(mapInventoryRow(row));
    inventoryByProduct.set(row.product_id, arr);
  }

  const submissionsByProduct = new Map<string, ProductSubmissionRecord[]>();
  for (const row of (submissionsRes.data ?? []) as ProductSubmissionDbRow[]) {
    const arr = submissionsByProduct.get(row.product_id) ?? [];
    arr.push(mapSubmissionRow(row));
    submissionsByProduct.set(row.product_id, arr);
  }

  return productRows.map((row) =>
    mapProductRow(
      row,
      imagesByProduct.get(row.id) ?? [],
      variantsByProduct.get(row.id) ?? [],
      inventoryByProduct.get(row.id) ?? [],
      submissionsByProduct.get(row.id) ?? [],
    ),
  );
}

export function validateProductImageFile(file: File): string | null {
  if (!ALLOWED_PRODUCT_IMAGE_TYPES.includes(file.type)) {
    return `${file.name}: Only JPG, JPEG, PNG, and WebP images are supported.`;
  }
  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    return `${file.name}: Image must be 5 MB or smaller.`;
  }
  return null;
}

export const productService = {
  /**
   * Validates and uploads a product/brand image to the public `product-media` bucket.
   */
  async uploadProductMediaFile(
    userId: string,
    file: File,
    folder: 'products' | 'brand-logo' = 'products',
    onProgress?: (percent: number) => void,
  ): Promise<{ storagePath: string; publicUrl: string }> {
    const client = requireSupabaseClient();
    const validationError = validateProductImageFile(file);
    if (validationError) {
      throw new Error(validationError);
    }

    onProgress?.(15);
    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
    const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
    const storagePath = `${userId}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

    onProgress?.(45);
    const { error: uploadError } = await client.storage
      .from(PRODUCT_MEDIA_BUCKET)
      .upload(storagePath, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      throw uploadError;
    }

    onProgress?.(85);
    const { data: urlData } = client.storage
      .from(PRODUCT_MEDIA_BUCKET)
      .getPublicUrl(storagePath);

    onProgress?.(100);
    return {
      storagePath,
      publicUrl: urlData.publicUrl,
    };
  },

  async listBrandProducts(brandId: string): Promise<BrandProductRecord[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('products')
      .select('*, brands(name, slug)')
      .eq('brand_id', brandId)
      .is('archived_at', null)
      .order('updated_at', { ascending: false });

    if (error) {
      throw error;
    }

    return hydrateProductRelations((data ?? []) as ProductDbRow[], true);
  },

  async getBrandProductById(
    productId: string,
    brandId: string,
  ): Promise<BrandProductRecord | null> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('products')
      .select('*, brands(name, slug)')
      .eq('id', productId)
      .eq('brand_id', brandId)
      .is('archived_at', null)
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      return null;
    }

    const [hydrated] = await hydrateProductRelations([data as ProductDbRow], true);
    return hydrated ?? null;
  },

  /**
   * Saves a product as Draft or submits it for Admin Approval.
   * Editing an already Published & approved product stages important field edits in `pending_revision`
   * so unreviewed changes never alter public catalog data before admin approval.
   */
  async saveBrandProduct(input: BrandProductSaveInput): Promise<BrandProductRecord> {
    const client = requireSupabaseClient();

    const variantStockTotal =
      input.variants.length > 0
        ? input.variants.reduce((sum, v) => sum + Math.max(0, Number(v.stockQuantity) || 0), 0)
        : Math.max(0, Number(input.stockQuantity) || 0);

    const threshold = Math.max(0, Number(input.lowStockThreshold) || 5);
    const computedStockStatus = computeStockStatusLocal(variantStockTotal, threshold);

    const commonPayload = {
      name: input.name.trim(),
      short_description: input.shortDescription.trim(),
      detailed_description: input.detailedDescription.trim(),
      sku: input.sku.trim(),
      product_category: input.productCategory,
      gender_category: input.genderCategory,
      selling_price_inr: Number(input.sellingPriceInr),
      original_price_inr:
        input.originalPriceInr && input.originalPriceInr > 0
          ? Number(input.originalPriceInr)
          : null,
      tax_info: input.taxInfo.trim() || null,
      material_composition: input.materialComposition.trim() || null,
      fabric_type: input.fabricType.trim() || null,
      product_weight: input.productWeight.trim() || null,
      care_instructions: input.careInstructions.trim() || null,
      country_of_origin: input.countryOfOrigin.trim() || null,
      manufacturing_details: input.manufacturingDetails.trim() || null,
      packaging_details: input.packagingDetails.trim() || null,
      sustainable_materials: input.sustainableMaterials.trim() || null,
      circularity_details: input.circularityDetails.trim() || null,
      ethical_production: input.ethicalProduction.trim() || null,
      certifications_claimed: input.certificationsClaimed.trim() || null,
      end_of_life_instructions: input.endOfLifeInstructions.trim() || null,
      package_dimensions: input.packageDimensions.trim() || null,
      dispatch_time: input.dispatchTime.trim() || null,
      shipping_info: input.shippingInfo.trim() || null,
    };

    let savedProductId: string;
    let isPublishedRevision = false;

    if (input.productId) {
      const { data: existingRow, error: fetchError } = await client
        .from('products')
        .select('*')
        .eq('id', input.productId)
        .eq('brand_id', input.brandId)
        .single();

      if (fetchError || !existingRow) {
        throw fetchError ?? new Error('Product record could not be located for this brand.');
      }

      const existing = existingRow as ProductDbRow;
      savedProductId = existing.id;

      if (existing.is_approved) {
        // Already approved/published product: preserve public approved fields cleanly and queue revisions
        if (input.submitIntent === 'draft') {
          const { error: unpublishError } = await client
            .from('products')
            .update({
              ...commonPayload,
              status: 'Draft',
              stock_quantity: variantStockTotal,
              low_stock_threshold: threshold,
              has_variants: input.variants.length > 0,
              size_options: input.sizeOptions,
              color_options: input.colorOptions,
              stock_status: computedStockStatus,
              pending_revision: null,
              revision_status: 'None',
            })
            .eq('id', existing.id)
            .eq('brand_id', input.brandId);

          if (unpublishError) throw unpublishError;
        } else {
          isPublishedRevision = true;
          const revisionPayload: BrandProductRevisionPayload = commonPayload;
          const { error: revError } = await client
            .from('products')
            .update({
              stock_quantity: variantStockTotal,
              low_stock_threshold: threshold,
              has_variants: input.variants.length > 0,
              size_options: input.sizeOptions,
              color_options: input.colorOptions,
              stock_status: computedStockStatus,
              pending_revision: revisionPayload,
              revision_status: 'Pending Approval',
            })
            .eq('id', existing.id)
            .eq('brand_id', input.brandId);

          if (revError) throw revError;
        }
      } else {
        const nextStatus: ProductWorkflowStatus =
          input.submitIntent === 'submit' ? 'Pending Approval' : 'Draft';

        const { error: updateError } = await client
          .from('products')
          .update({
            ...commonPayload,
            status: nextStatus,
            stock_quantity: variantStockTotal,
            low_stock_threshold: threshold,
            has_variants: input.variants.length > 0,
            size_options: input.sizeOptions,
            color_options: input.colorOptions,
            stock_status: computedStockStatus,
          })
          .eq('id', existing.id)
          .eq('brand_id', input.brandId);

        if (updateError) throw updateError;
      }
    } else {
      const nextStatus: ProductWorkflowStatus =
        input.submitIntent === 'submit' ? 'Pending Approval' : 'Draft';

      const { data: inserted, error: insertError } = await client
        .from('products')
        .insert({
          brand_id: input.brandId,
          created_by: input.userId,
          slug: slugifyProductName(input.name),
          ...commonPayload,
          currency: 'INR',
          stock_quantity: variantStockTotal,
          low_stock_threshold: threshold,
          has_variants: input.variants.length > 0,
          size_options: input.sizeOptions,
          color_options: input.colorOptions,
          stock_status: computedStockStatus,
          status: nextStatus,
          is_approved: false,
        })
        .select('id')
        .single();

      if (insertError || !inserted) {
        throw insertError ?? new Error('Unable to save new product record.');
      }

      savedProductId = inserted.id as string;
    }

    // Sync product images (replace ordered set)
    const { error: deleteImgErr } = await client
      .from('product_images')
      .delete()
      .eq('product_id', savedProductId)
      .eq('brand_id', input.brandId);
    if (deleteImgErr) throw deleteImgErr;

    if (input.images.length > 0) {
      const { error: insertImgErr } = await client.from('product_images').insert(
        input.images.map((img, index) => ({
          product_id: savedProductId,
          brand_id: input.brandId,
          storage_path: img.storagePath,
          public_url: img.publicUrl,
          image_role: img.imageRole,
          alt_text: img.altText.trim() || `${input.name.trim()} view ${index + 1}`,
          display_order: index,
        })),
      );
      if (insertImgErr) throw insertImgErr;
    }

    // Sync variants + inventory
    const { error: delInvErr } = await client
      .from('inventory')
      .delete()
      .eq('product_id', savedProductId)
      .eq('brand_id', input.brandId);
    if (delInvErr) throw delInvErr;

    const { error: delVarErr } = await client
      .from('product_variants')
      .delete()
      .eq('product_id', savedProductId)
      .eq('brand_id', input.brandId);
    if (delVarErr) throw delVarErr;

    if (input.variants.length > 0) {
      const { data: insertedVariants, error: insVarErr } = await client
        .from('product_variants')
        .insert(
          input.variants.map((v) => ({
            product_id: savedProductId,
            brand_id: input.brandId,
            sku: v.sku.trim() || input.sku.trim(),
            size: v.size.trim() || null,
            color: v.color.trim() || null,
            price_override_inr:
              v.priceOverrideInr && v.priceOverrideInr > 0
                ? Number(v.priceOverrideInr)
                : null,
            stock_quantity: Math.max(0, Number(v.stockQuantity) || 0),
            stock_status: computeStockStatusLocal(
              Math.max(0, Number(v.stockQuantity) || 0),
              threshold,
            ),
            is_active: v.isActive,
          })),
        )
        .select('*');

      if (insVarErr) throw insVarErr;

      if (insertedVariants && insertedVariants.length > 0) {
        const { error: insInvErr } = await client.from('inventory').insert(
          (insertedVariants as ProductVariantDbRow[]).map((variantRow) => ({
            product_id: savedProductId,
            variant_id: variantRow.id,
            brand_id: input.brandId,
            sku: variantRow.sku,
            quantity_available: variantRow.stock_quantity,
            low_stock_threshold: threshold,
            stock_status: computeStockStatusLocal(variantRow.stock_quantity, threshold),
            updated_by: input.userId,
          })),
        );
        if (insInvErr) throw insInvErr;
      }
    } else {
      const { error: insDefaultInvErr } = await client.from('inventory').insert({
        product_id: savedProductId,
        variant_id: null,
        brand_id: input.brandId,
        sku: input.sku.trim(),
        quantity_available: variantStockTotal,
        low_stock_threshold: threshold,
        stock_status: computedStockStatus,
        updated_by: input.userId,
      });
      if (insDefaultInvErr) throw insDefaultInvErr;
    }

    // Record submission entry when submitted for admin approval
    if (input.submitIntent === 'submit') {
      const { error: subErr } = await client.from('product_submissions').insert({
        product_id: savedProductId,
        brand_id: input.brandId,
        submitted_by: input.userId,
        submission_type: isPublishedRevision
          ? 'revision_update'
          : input.productId
            ? 'resubmission'
            : 'initial_submission',
        status: 'Pending Approval',
        snapshot: {
          ...commonPayload,
          stock_quantity: variantStockTotal,
          image_count: input.images.length,
        },
      });
      if (subErr) throw subErr;
    }

    const reloaded = await this.getBrandProductById(savedProductId, input.brandId);
    if (!reloaded) {
      throw new Error('Saved product could not be reloaded.');
    }
    return reloaded;
  },

  async deleteOrArchiveProduct(
    productId: string,
    brandId: string,
    hasOrders: boolean,
  ): Promise<'deleted' | 'archived'> {
    const client = requireSupabaseClient();

    if (hasOrders) {
      const { error } = await client
        .from('products')
        .update({ archived_at: new Date().toISOString(), status: 'Draft' })
        .eq('id', productId)
        .eq('brand_id', brandId);
      if (error) throw error;
      return 'archived';
    }

    const { error } = await client
      .from('products')
      .delete()
      .eq('id', productId)
      .eq('brand_id', brandId)
      .eq('has_orders', false);

    if (error) throw error;
    return 'deleted';
  },

  async updateProductInventory(params: {
    productId: string;
    brandId: string;
    userId: string;
    lowStockThreshold: number;
    items: Array<{
      inventoryId: string;
      variantId: string | null;
      quantityAvailable: number;
    }>;
  }): Promise<void> {
    const client = requireSupabaseClient();
    const threshold = Math.max(0, params.lowStockThreshold);

    for (const item of params.items) {
      const qty = Math.max(0, Math.floor(item.quantityAvailable));
      const status = computeStockStatusLocal(qty, threshold);

      const { error: invErr } = await client
        .from('inventory')
        .update({
          quantity_available: qty,
          low_stock_threshold: threshold,
          stock_status: status,
          updated_by: params.userId,
        })
        .eq('id', item.inventoryId)
        .eq('brand_id', params.brandId);

      if (invErr) throw invErr;

      if (item.variantId) {
        const { error: varErr } = await client
          .from('product_variants')
          .update({
            stock_quantity: qty,
            stock_status: status,
          })
          .eq('id', item.variantId)
          .eq('brand_id', params.brandId);

        if (varErr) throw varErr;
      }
    }

    const totalStock = params.items.reduce(
      (sum, item) => sum + Math.max(0, Math.floor(item.quantityAvailable)),
      0,
    );

    const { data: prodRow, error: prodFetchErr } = await client
      .from('products')
      .select('status, is_approved')
      .eq('id', params.productId)
      .eq('brand_id', params.brandId)
      .single();

    if (prodFetchErr) throw prodFetchErr;

    const nextWorkflowStatus =
      prodRow.is_approved && totalStock === 0 && prodRow.status === 'Published'
        ? 'Out of Stock'
        : prodRow.is_approved && totalStock > 0 && prodRow.status === 'Out of Stock'
          ? 'Published'
          : undefined;

    const { error: prodUpdateErr } = await client
      .from('products')
      .update({
        stock_quantity: totalStock,
        low_stock_threshold: threshold,
        stock_status: computeStockStatusLocal(totalStock, threshold),
        ...(nextWorkflowStatus ? { status: nextWorkflowStatus } : {}),
      })
      .eq('id', params.productId)
      .eq('brand_id', params.brandId);

    if (prodUpdateErr) throw prodUpdateErr;
  },

  /**
   * Owner/Admin: list all product submissions across all brands for approval review.
   */
  async listProductsForAdmin(filters?: {
    status?: ProductWorkflowStatus | 'Pending Revision' | 'All';
    search?: string;
  }): Promise<BrandProductRecord[]> {
    const client = requireSupabaseClient();
    let query = client
      .from('products')
      .select('*, brands(name, slug)')
      .is('archived_at', null)
      .order('updated_at', { ascending: false });

    if (filters?.status && filters.status !== 'All') {
      if (filters.status === 'Pending Revision') {
        query = query.eq('revision_status', 'Pending Approval');
      } else {
        query = query.eq('status', filters.status);
      }
    }

    if (filters?.search && filters.search.trim()) {
      const term = filters.search.trim();
      query = query.or(`name.ilike.%${term}%,sku.ilike.%${term}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    return hydrateProductRelations((data ?? []) as ProductDbRow[], true);
  },

  async reviewProductSubmission(
    productId: string,
    action: AdminProductReviewAction,
    feedback?: string,
  ): Promise<BrandProductRecord> {
    const client = requireSupabaseClient();
    const { data, error } = await client.rpc('review_product_submission', {
      p_product_id: productId,
      p_action: action,
      p_feedback: feedback?.trim() ? feedback.trim() : null,
    });

    if (error) throw error;
    const [hydrated] = await hydrateProductRelations([data as ProductDbRow], true);
    return hydrated;
  },

  /**
   * Customer Storefront: fetch only approved and published products cleanly.
   * Returns [] safely if Supabase credentials are not configured yet.
   */
  async listPublicPublishedProducts(): Promise<BrandProductRecord[]> {
    const client = getSupabaseClient();
    if (!client) {
      return [];
    }

    const { data, error } = await client
      .from('products')
      .select('*, brands(name, slug)')
      .eq('status', 'Published')
      .eq('is_approved', true)
      .is('archived_at', null)
      .order('created_at', { ascending: false });

    if (error || !data) {
      return [];
    }

    return hydrateProductRelations(data as ProductDbRow[], false);
  },

  async getPublicPublishedProductBySlug(
    slug: string,
  ): Promise<BrandProductRecord | null> {
    const client = getSupabaseClient();
    if (!client) {
      return null;
    }

    const { data, error } = await client
      .from('products')
      .select('*, brands(name, slug)')
      .eq('slug', slug)
      .eq('status', 'Published')
      .eq('is_approved', true)
      .is('archived_at', null)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    const [hydrated] = await hydrateProductRelations([data as ProductDbRow], false);
    return hydrated ?? null;
  },
};
