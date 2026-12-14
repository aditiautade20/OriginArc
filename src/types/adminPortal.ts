export type MarketplaceCategoryKind = 'gender' | 'product_type';

export type OrderOverallStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Refunded';

export type OrderPaymentStatus =
  | 'Pending'
  | 'Paid'
  | 'Failed'
  | 'Refunded'
  | 'Partially Refunded';

export type FulfilmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type VendorPayoutStatus =
  | 'Awaiting Settlement'
  | 'Scheduled'
  | 'Settled'
  | 'On Hold';

export interface AdminBrandOverviewRecord {
  id: string;
  applicationId: string | null;
  ownerId: string;
  name: string;
  slug: string;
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
  certificationsClaimed: string | null;
  applicationDate: string | null;
  applicationRef: string | null;
  status: 'pending' | 'approved' | 'suspended' | 'rejected';
  productCount: number;
  orderCount: number;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCustomerRecord {
  id: string;
  fullName: string | null;
  email: string;
  phone: string | null;
  role: 'customer' | 'brand' | 'admin';
  accountStatus: 'active' | 'suspended';
  createdAt: string;
  orderCount: number;
  totalSpentInr: number;
}

export interface AdminOrderItemRecord {
  id: string;
  orderId: string;
  vendorOrderId: string;
  productId: string | null;
  brandId: string;
  brandName?: string;
  productName: string;
  sku: string;
  size: string | null;
  color: string | null;
  quantity: number;
  unitPriceInr: number;
  lineTotalInr: number;
}

export interface AdminVendorOrderRecord {
  id: string;
  vendorOrderNumber: string;
  parentOrderId: string;
  brandId: string;
  brandName: string;
  fulfilmentStatus: FulfilmentStatus;
  subtotalInr: number;
  commissionRatePct: number;
  platformCommissionInr: number;
  brandPayoutDueInr: number;
  payoutStatus: VendorPayoutStatus;
  carrierName: string | null;
  trackingNumber: string | null;
  createdAt: string;
  items: AdminOrderItemRecord[];
}

export interface AdminOrderRecord {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string | null;
  customerEmail: string;
  status: OrderOverallStatus;
  paymentStatus: OrderPaymentStatus;
  fulfilmentStatus: FulfilmentStatus;
  currency: 'INR';
  subtotalInr: number;
  discountInr: number;
  shippingInr: number;
  totalInr: number;
  shippingAddress: Record<string, string | undefined>;
  customerNotes: string | null;
  placedAt: string;
  createdAt: string;
  vendorOrders: AdminVendorOrderRecord[];
  itemsCount: number;
}

export interface AdminPaymentRecord {
  id: string;
  orderId: string;
  orderNumber?: string;
  provider: string;
  providerPaymentId: string | null;
  providerOrderId: string | null;
  amountInr: number;
  currency: 'INR';
  status: 'Pending' | 'Authorized' | 'Captured' | 'Failed' | 'Refunded';
  verifiedAt: string | null;
  createdAt: string;
}

export interface MarketplaceCategoryRecord {
  id: string;
  name: string;
  slug: string;
  kind: MarketplaceCategoryKind;
  description: string | null;
  isVisible: boolean;
  sortOrder: number;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HomepageSectionRecord {
  id: string;
  sectionKey: string;
  title: string;
  sortOrder: number;
  isEnabled: boolean;
  content: Record<string, unknown>;
  updatedAt: string;
}

export type ImpactRecordType =
  | 'material'
  | 'certification'
  | 'claim'
  | 'circularity_note'
  | 'statistic';

export interface ImpactRecordItem {
  id: string;
  recordType: ImpactRecordType;
  title: string;
  summary: string;
  sourceName: string;
  sourceUrl: string | null;
  supportingEvidence: string;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformSettingsRecord {
  id: number;
  marketplaceName: string;
  contactEmail: string;
  contactPhone: string;
  defaultCurrency: 'INR';
  commissionRatePct: number;
  requireBrandApproval: boolean;
  requireProductApproval: boolean;
  allowGuestBrowse: boolean;
  orderNotificationsEnabled: boolean;
  razorpayIntegrated: boolean;
  updatedAt: string;
}

export interface AdminAuditLogRecord {
  id: string;
  actorId: string | null;
  actionType: string;
  targetTable: string;
  targetId: string | null;
  targetLabel: string | null;
  details: Record<string, unknown>;
  createdAt: string;
}
