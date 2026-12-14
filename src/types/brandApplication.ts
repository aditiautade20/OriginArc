export type BrandApplicationStatus =
  | 'Pending'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'More Information Required';

export type BrandReviewAction =
  | 'approve'
  | 'reject'
  | 'request_more_info'
  | 'mark_under_review';

export const BRAND_APPLICATION_STATUSES: BrandApplicationStatus[] = [
  'Pending',
  'Under Review',
  'Approved',
  'Rejected',
  'More Information Required',
];

export const BRAND_PRIMARY_CATEGORIES = [
  'Contemporary & Artisanal Wear',
  'Circular Yoga & Activewear',
  'Biodegradable Lounge & Sleepwear',
  'Agri-Waste Accessories',
  'Denim & Tailoring',
  'Knitwear & Natural Fibres',
] as const;

export const BRAND_PRODUCT_CATEGORY_OPTIONS = [
  'Dresses & Tunics',
  'Outerwear & Jackets',
  'Tops & Shirts',
  'Trousers & Skirts',
  'Yoga & Activewear',
  'Loungewear & Sleepwear',
  'Bags & Agri-Waste Accessories',
  'Scarves & Wraps',
] as const;

export interface BrandApplicationRecord {
  id: string;
  applicationRef: string;
  applicantUserId: string;

  brandName: string;
  brandSlug: string;
  logoPath: string | null;
  websiteUrl: string | null;
  instagramHandle: string | null;
  yearEstablished: number | null;
  brandDescription: string;
  brandCategory: string;
  country: string;
  city: string;

  contactName: string;
  businessEmail: string;
  phone: string;
  designation: string;

  productCategories: string[];
  materialsUsed: string;
  manufacturingProcess: string;
  sustainabilityPractices: string;
  ethicalSourcing: string;
  certificationsClaimed: string | null;
  wasteManagement: string;
  endOfLifeApproach: string;

  cataloguePdfPath: string | null;
  certificatePaths: string[];
  additionalMessage: string | null;

  status: BrandApplicationStatus;
  rejectionReason: string | null;
  infoRequestedMessage: string | null;
  adminFeedback: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BrandApplicationAuditLog {
  id: string;
  applicationId: string;
  actorId: string;
  action: 'submitted' | 'marked_under_review' | 'requested_more_info' | 'approved' | 'rejected';
  previousStatus: string | null;
  newStatus: string;
  notes: string | null;
  createdAt: string;
}

export interface BrandApplicationFormInput {
  brandName: string;
  logoFile: File | null;
  websiteUrl: string;
  instagramHandle: string;
  yearEstablished: string;
  brandDescription: string;
  brandCategory: string;
  country: string;
  city: string;

  contactName: string;
  businessEmail: string;
  phone: string;
  designation: string;

  productCategories: string[];
  materialsUsed: string;
  manufacturingProcess: string;
  sustainabilityPractices: string;
  ethicalSourcing: string;
  certificationsClaimed: string;
  wasteManagement: string;
  endOfLifeApproach: string;

  cataloguePdfFile: File | null;
  certificateFiles: File[];
  additionalMessage: string;
}

export interface ApprovedBrandProfile {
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
  status: 'pending' | 'approved' | 'suspended' | 'rejected';
  approvedAt: string | null;
  createdAt: string;
}
