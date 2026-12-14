import type { MainCategory, ProductCategory } from './catalog';

export type ProductWorkflowStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Published'
  | 'Rejected'
  | 'Changes Requested'
  | 'Out of Stock';

export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';

export type ProductRevisionStatus =
  | 'None'
  | 'Pending Approval'
  | 'Changes Requested'
  | 'Rejected';

export type ProductImageRole =
  | 'main'
  | 'front'
  | 'back'
  | 'detail'
  | 'material'
  | 'additional';

export const PRODUCT_IMAGE_ROLES: Array<{ value: ProductImageRole; label: string }> = [
  { value: 'main', label: 'Main Product Image' },
  { value: 'front', label: 'Front View' },
  { value: 'back', label: 'Back View' },
  { value: 'detail', label: 'Detail Shot' },
  { value: 'material', label: 'Material / Texture' },
  { value: 'additional', label: 'Additional View' },
];

export const PRODUCT_WORKFLOW_STATUSES: ProductWorkflowStatus[] = [
  'Draft',
  'Pending Approval',
  'Published',
  'Rejected',
  'Changes Requested',
  'Out of Stock',
];

export type GenderCategory = Exclude<MainCategory, 'All'>;

export interface ProductImageRecord {
  id: string;
  productId: string;
  brandId: string;
  storagePath: string;
  publicUrl: string;
  imageRole: ProductImageRole;
  altText: string;
  displayOrder: number;
  createdAt: string;
}

export interface ProductVariantRecord {
  id: string;
  productId: string;
  brandId: string;
  sku: string;
  size: string | null;
  color: string | null;
  priceOverrideInr: number | null;
  stockQuantity: number;
  stockStatus: StockStatus;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryRecord {
  id: string;
  productId: string;
  variantId: string | null;
  brandId: string;
  sku: string;
  quantityAvailable: number;
  lowStockThreshold: number;
  stockStatus: StockStatus;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductSubmissionRecord {
  id: string;
  productId: string;
  brandId: string;
  submittedBy: string;
  submissionType: 'initial_submission' | 'resubmission' | 'revision_update';
  status: 'Pending Approval' | 'Approved' | 'Rejected' | 'Changes Requested';
  snapshot: Record<string, unknown>;
  adminFeedback: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BrandProductRevisionPayload {
  name?: string;
  short_description?: string;
  detailed_description?: string;
  sku?: string;
  product_category?: ProductCategory | string;
  gender_category?: GenderCategory;
  selling_price_inr?: number;
  original_price_inr?: number | null;
  tax_info?: string | null;
  material_composition?: string | null;
  fabric_type?: string | null;
  product_weight?: string | null;
  care_instructions?: string | null;
  country_of_origin?: string | null;
  manufacturing_details?: string | null;
  packaging_details?: string | null;
  sustainable_materials?: string | null;
  circularity_details?: string | null;
  ethical_production?: string | null;
  certifications_claimed?: string | null;
  end_of_life_instructions?: string | null;
  package_dimensions?: string | null;
  dispatch_time?: string | null;
  shipping_info?: string | null;
}

export interface BrandProductRecord {
  id: string;
  brandId: string;
  brandName?: string;
  brandSlug?: string;
  createdBy: string;

  name: string;
  slug: string;
  shortDescription: string;
  detailedDescription: string;
  sku: string;
  productCategory: ProductCategory | string;
  genderCategory: GenderCategory;

  sellingPriceInr: number;
  originalPriceInr: number | null;
  taxInfo: string | null;
  currency: 'INR';

  stockQuantity: number;
  lowStockThreshold: number;
  hasVariants: boolean;
  sizeOptions: string[];
  colorOptions: string[];
  stockStatus: StockStatus;

  materialComposition: string | null;
  fabricType: string | null;
  productWeight: string | null;
  careInstructions: string | null;
  countryOfOrigin: string | null;
  manufacturingDetails: string | null;
  packagingDetails: string | null;

  sustainableMaterials: string | null;
  circularityDetails: string | null;
  ethicalProduction: string | null;
  certificationsClaimed: string | null;
  endOfLifeInstructions: string | null;

  packageDimensions: string | null;
  dispatchTime: string | null;
  shippingInfo: string | null;

  status: ProductWorkflowStatus;
  isApproved: boolean;
  approvedBy: string | null;
  approvedAt: string | null;
  rejectionReason: string | null;
  adminFeedback: string | null;

  pendingRevision: BrandProductRevisionPayload | null;
  revisionStatus: ProductRevisionStatus;

  hasOrders: boolean;
  archivedAt: string | null;

  createdAt: string;
  updatedAt: string;

  images: ProductImageRecord[];
  variants: ProductVariantRecord[];
  inventory: InventoryRecord[];
  submissions: ProductSubmissionRecord[];
}

export interface StagedProductImageInput {
  id?: string;
  storagePath: string;
  publicUrl: string;
  imageRole: ProductImageRole;
  altText: string;
}

export interface ProductVariantInput {
  id?: string;
  sku: string;
  size: string;
  color: string;
  priceOverrideInr: number | null;
  stockQuantity: number;
  isActive: boolean;
}

export interface BrandProductSaveInput {
  productId?: string;
  brandId: string;
  userId: string;

  name: string;
  shortDescription: string;
  detailedDescription: string;
  sku: string;
  productCategory: ProductCategory | string;
  genderCategory: GenderCategory;

  sellingPriceInr: number;
  originalPriceInr: number | null;
  taxInfo: string;

  stockQuantity: number;
  lowStockThreshold: number;
  sizeOptions: string[];
  colorOptions: string[];
  variants: ProductVariantInput[];

  materialComposition: string;
  fabricType: string;
  productWeight: string;
  careInstructions: string;
  countryOfOrigin: string;
  manufacturingDetails: string;
  packagingDetails: string;

  sustainableMaterials: string;
  circularityDetails: string;
  ethicalProduction: string;
  certificationsClaimed: string;
  endOfLifeInstructions: string;

  packageDimensions: string;
  dispatchTime: string;
  shippingInfo: string;

  images: StagedProductImageInput[];
  submitIntent: 'draft' | 'submit';
}

export interface BrandDashboardMetrics {
  totalProducts: number;
  publishedProducts: number;
  pendingApproval: number;
  rejectedProducts: number;
  changesRequested: number;
  lowStockProducts: number;
  outOfStockProducts: number;
}

export interface BrandFullProfile {
  id: string;
  applicationId: string | null;
  ownerId: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  category: string | null;
  originCountry: string | null;
  city: string | null;
  websiteUrl: string | null;
  instagramHandle: string | null;
  yearEstablished: number | null;
  logoUrl: string | null;
  materialsSummary: string | null;
  sustainabilitySummary: string | null;
  contactName: string | null;
  businessEmail: string | null;
  phone: string | null;
  defaultDispatchTime: string | null;
  defaultPackagingDetails: string | null;
  notificationEmailEnabled: boolean;
  status: string;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BrandChangeRequestRecord {
  id: string;
  brandId: string;
  brandName?: string;
  submittedBy: string;
  requestedChanges: Record<string, string | null>;
  status: 'Pending' | 'Approved' | 'Rejected';
  adminNotes: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type AdminProductReviewAction = 'approve' | 'reject' | 'request_changes';
