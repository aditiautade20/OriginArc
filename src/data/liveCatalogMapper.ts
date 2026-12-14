import type { BrandProductRecord, CategorySlug, ProductCategory, SampleProduct } from '@/types';

function inferStoreCategorySlug(category: string): {
  slug: CategorySlug;
  name: string;
  normalizedCategory: ProductCategory;
} {
  if (category === 'Activewear') {
    return {
      slug: 'circular-activewear',
      name: 'Circular Yoga & Activewear',
      normalizedCategory: 'Activewear',
    };
  }
  if (category === 'Lounge & Sleepwear') {
    return {
      slug: 'lounge-sleepwear',
      name: 'Biodegradable Lounge & Sleepwear',
      normalizedCategory: 'Lounge & Sleepwear',
    };
  }
  if (category === 'Accessories' || category === 'Bags') {
    return {
      slug: 'agri-waste-accessories',
      name: 'Agri-Waste Accessories',
      normalizedCategory: category,
    };
  }
  const normalized: ProductCategory =
    category === 'Pants' ? 'Trousers & Pants' : (category as ProductCategory);
  return {
    slug: 'artisanal-wear',
    name: 'Contemporary & Artisanal Wear',
    normalizedCategory: normalized,
  };
}

export function mapPublishedProductToCatalogItem(
  record: BrandProductRecord,
  orderIndex = 0,
): SampleProduct {
  const mappedCat = inferStoreCategorySlug(record.productCategory);
  const primaryImg = record.images[0];
  const sizes =
    record.sizeOptions.length > 0
      ? record.sizeOptions
      : record.variants
          .map((v) => v.size)
          .filter((s): s is string => Boolean(s))
          .filter((s, idx, arr) => arr.indexOf(s) === idx);

  return {
    id: record.id,
    slug: record.slug,
    title: record.name,
    brandSlug: record.brandSlug ?? record.brandId,
    brandName: record.brandName ?? 'Approved Partner Brand',
    categorySlug: mappedCat.slug,
    categoryName: mappedCat.name,
    mainCategory: record.genderCategory,
    productCategory: mappedCat.normalizedCategory,
    priceInr: record.sellingPriceInr,
    originalPriceInr: record.originalPriceInr,
    taxInfo: record.taxInfo,
    sku: record.sku,
    sizes: sizes.length > 0 ? sizes : ['One Size'],
    colorOptions: record.colorOptions,
    circularityTag:
      record.certificationsClaimed ||
      record.fabricType ||
      record.stockStatus ||
      'Verified Listing',
    materialSummary:
      record.materialComposition || record.shortDescription || 'Verified sustainable garment',
    provenanceNote:
      record.circularityDetails ||
      record.sustainableMaterials ||
      record.shortDescription ||
      'Submitted and approved via OriginArc Partner Studio.',
    detailedDescription: record.detailedDescription,
    careInstructions: record.careInstructions,
    countryOfOrigin: record.countryOfOrigin,
    sustainableMaterials: record.sustainableMaterials,
    endOfLifeInstructions: record.endOfLifeInstructions,
    dispatchTime: record.dispatchTime,
    shippingInfo: record.shippingInfo,
    stockQuantity: record.stockQuantity,
    stockStatus: record.stockStatus,
    isDemoData: false,
    isLiveCatalog: true,
    createdAtOrder: Date.parse(record.createdAt) || orderIndex,
    image: primaryImg?.publicUrl ?? '',
    imageAlt: primaryImg?.altText || record.name,
    gallery: record.images.map((img) => ({
      src: img.publicUrl,
      alt: img.altText || record.name,
    })),
  };
}
