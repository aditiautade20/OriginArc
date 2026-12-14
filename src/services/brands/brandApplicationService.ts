import type {
  ApprovedBrandProfile,
  BrandApplicationAuditLog,
  BrandApplicationFormInput,
  BrandApplicationRecord,
  BrandApplicationStatus,
  BrandReviewAction,
} from '@/types';
import { requireSupabaseClient } from '@/services/supabase/client';

const BUCKET_NAME = 'brand-application-docs';

export const ALLOWED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const ALLOWED_CATALOGUE_TYPES = ['application/pdf'];
export const ALLOWED_CERTIFICATE_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
];

export const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB

interface BrandApplicationDbRow {
  id: string;
  application_ref: string;
  applicant_user_id: string;
  brand_name: string;
  brand_slug: string;
  logo_path: string | null;
  website_url: string | null;
  instagram_handle: string | null;
  year_established: number | null;
  brand_description: string;
  brand_category: string;
  country: string;
  city: string;
  contact_name: string;
  business_email: string;
  phone: string;
  designation: string;
  product_categories: string[];
  materials_used: string;
  manufacturing_process: string;
  sustainability_practices: string;
  ethical_sourcing: string;
  certifications_claimed: string | null;
  waste_management: string;
  end_of_life_approach: string;
  catalogue_pdf_path: string | null;
  certificate_paths: string[];
  additional_message: string | null;
  status: BrandApplicationStatus;
  rejection_reason: string | null;
  info_requested_message: string | null;
  admin_feedback: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface AuditLogDbRow {
  id: string;
  application_id: string;
  actor_id: string;
  action: BrandApplicationAuditLog['action'];
  previous_status: string | null;
  new_status: string;
  notes: string | null;
  created_at: string;
}

interface ApprovedBrandDbRow {
  id: string;
  application_id: string | null;
  owner_id: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  category: string | null;
  origin_country: string | null;
  city: string | null;
  website_url: string | null;
  instagram_handle: string | null;
  year_established: number | null;
  logo_url: string | null;
  materials_summary: string | null;
  sustainability_summary: string | null;
  status: ApprovedBrandProfile['status'];
  approved_at: string | null;
  created_at: string;
}

function mapApplicationRow(row: BrandApplicationDbRow): BrandApplicationRecord {
  return {
    id: row.id,
    applicationRef: row.application_ref,
    applicantUserId: row.applicant_user_id,
    brandName: row.brand_name,
    brandSlug: row.brand_slug,
    logoPath: row.logo_path,
    websiteUrl: row.website_url,
    instagramHandle: row.instagram_handle,
    yearEstablished: row.year_established,
    brandDescription: row.brand_description,
    brandCategory: row.brand_category,
    country: row.country,
    city: row.city,
    contactName: row.contact_name,
    businessEmail: row.business_email,
    phone: row.phone,
    designation: row.designation,
    productCategories: row.product_categories ?? [],
    materialsUsed: row.materials_used,
    manufacturingProcess: row.manufacturing_process,
    sustainabilityPractices: row.sustainability_practices,
    ethicalSourcing: row.ethical_sourcing,
    certificationsClaimed: row.certifications_claimed,
    wasteManagement: row.waste_management,
    endOfLifeApproach: row.end_of_life_approach,
    cataloguePdfPath: row.catalogue_pdf_path,
    certificatePaths: row.certificate_paths ?? [],
    additionalMessage: row.additional_message,
    status: row.status,
    rejectionReason: row.rejection_reason,
    infoRequestedMessage: row.info_requested_message,
    adminFeedback: row.admin_feedback,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAuditRow(row: AuditLogDbRow): BrandApplicationAuditLog {
  return {
    id: row.id,
    applicationId: row.application_id,
    actorId: row.actor_id,
    action: row.action,
    previousStatus: row.previous_status,
    newStatus: row.new_status,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

function mapApprovedBrandRow(row: ApprovedBrandDbRow): ApprovedBrandProfile {
  return {
    id: row.id,
    applicationId: row.application_id,
    ownerId: row.owner_id,
    name: row.name,
    slug: row.slug,
    tagline: row.tagline,
    description: row.description,
    category: row.category,
    originCountry: row.origin_country,
    city: row.city,
    websiteUrl: row.website_url,
    instagramHandle: row.instagram_handle,
    yearEstablished: row.year_established,
    logoUrl: row.logo_url,
    materialsSummary: row.materials_summary,
    sustainabilitySummary: row.sustainability_summary,
    status: row.status,
    approvedAt: row.approved_at,
    createdAt: row.created_at,
  };
}

function slugifyBrandName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'brand';
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '-').toLowerCase();
}

export function validateUploadFile(
  file: File,
  allowedTypes: string[],
  maxBytes: number,
  label: string,
): string | null {
  if (!allowedTypes.includes(file.type)) {
    return `${label}: unsupported file format (${file.type || 'unknown'}).`;
  }
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return `${label}: file exceeds maximum size of ${mb} MB.`;
  }
  return null;
}

async function uploadDocument(
  userId: string,
  folder: 'logo' | 'catalogue' | 'certificates',
  file: File,
): Promise<string> {
  const client = requireSupabaseClient();
  const path = `${userId}/${folder}/${Date.now()}-${sanitizeFilename(file.name)}`;

  const { error } = await client.storage.from(BUCKET_NAME).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });

  if (error) {
    throw error;
  }
  return path;
}

export const brandApplicationService = {
  async submitApplication(
    userId: string,
    input: BrandApplicationFormInput,
  ): Promise<BrandApplicationRecord> {
    const client = requireSupabaseClient();
    const businessEmail = input.businessEmail.trim().toLowerCase();

    // Prevent duplicate active or approved submission for the same business email
    const { data: existing } = await client
      .from('brand_applications')
      .select('id, status')
      .ilike('business_email', businessEmail)
      .in('status', ['Pending', 'Under Review', 'More Information Required', 'Approved'])
      .limit(1);

    if (existing && existing.length > 0) {
      throw new Error('idx_brand_applications_active_email');
    }

    const logoPath = input.logoFile
      ? await uploadDocument(userId, 'logo', input.logoFile)
      : null;

    const cataloguePdfPath = input.cataloguePdfFile
      ? await uploadDocument(userId, 'catalogue', input.cataloguePdfFile)
      : null;

    const certificatePaths: string[] = [];
    for (const certFile of input.certificateFiles) {
      const path = await uploadDocument(userId, 'certificates', certFile);
      certificatePaths.push(path);
    }

    const parsedYear = input.yearEstablished.trim()
      ? Number.parseInt(input.yearEstablished.trim(), 10)
      : null;

    const { data, error } = await client
      .from('brand_applications')
      .insert({
        applicant_user_id: userId,
        brand_name: input.brandName.trim(),
        brand_slug: slugifyBrandName(input.brandName),
        logo_path: logoPath,
        website_url: input.websiteUrl.trim() || null,
        instagram_handle: input.instagramHandle.trim() || null,
        year_established: Number.isFinite(parsedYear) ? parsedYear : null,
        brand_description: input.brandDescription.trim(),
        brand_category: input.brandCategory.trim(),
        country: input.country.trim(),
        city: input.city.trim(),
        contact_name: input.contactName.trim(),
        business_email: businessEmail,
        phone: input.phone.trim(),
        designation: input.designation.trim(),
        product_categories: input.productCategories,
        materials_used: input.materialsUsed.trim(),
        manufacturing_process: input.manufacturingProcess.trim(),
        sustainability_practices: input.sustainabilityPractices.trim(),
        ethical_sourcing: input.ethicalSourcing.trim(),
        certifications_claimed: input.certificationsClaimed.trim() || null,
        waste_management: input.wasteManagement.trim(),
        end_of_life_approach: input.endOfLifeApproach.trim(),
        catalogue_pdf_path: cataloguePdfPath,
        certificate_paths: certificatePaths,
        additional_message: input.additionalMessage.trim() || null,
        status: 'Pending',
      })
      .select('*')
      .single();

    if (error) {
      throw error;
    }

    const created = mapApplicationRow(data as BrandApplicationDbRow);

    // Record initial submission in audit trail
    await client.from('brand_application_audit_logs').insert({
      application_id: created.id,
      actor_id: userId,
      action: 'submitted',
      previous_status: null,
      new_status: 'Pending',
      notes: 'Initial brand partner application submitted.',
    });

    return created;
  },

  async listMyApplications(userId: string): Promise<BrandApplicationRecord[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('brand_applications')
      .select('*')
      .eq('applicant_user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return ((data ?? []) as BrandApplicationDbRow[]).map(mapApplicationRow);
  },

  async listAllApplicationsForAdmin(params?: {
    status?: BrandApplicationStatus | 'All';
    search?: string;
  }): Promise<BrandApplicationRecord[]> {
    const client = requireSupabaseClient();
    let query = client
      .from('brand_applications')
      .select('*')
      .order('created_at', { ascending: false });

    if (params?.status && params.status !== 'All') {
      query = query.eq('status', params.status);
    }

    const term = params?.search?.trim();
    if (term) {
      query = query.or(`brand_name.ilike.%${term}%,business_email.ilike.%${term}%`);
    }

    const { data, error } = await query;
    if (error) {
      throw error;
    }

    return ((data ?? []) as BrandApplicationDbRow[]).map(mapApplicationRow);
  },

  async listAuditLogs(applicationId: string): Promise<BrandApplicationAuditLog[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('brand_application_audit_logs')
      .select('*')
      .eq('application_id', applicationId)
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return ((data ?? []) as AuditLogDbRow[]).map(mapAuditRow);
  },

  /**
   * Executes owner/admin approval, rejection, info request, or under-review status change
   * strictly through the server-side SECURITY DEFINER `review_brand_application` PostgreSQL RPC.
   */
  async reviewApplication(
    applicationId: string,
    action: BrandReviewAction,
    notes?: string,
  ): Promise<BrandApplicationRecord> {
    const client = requireSupabaseClient();
    const { data, error } = await client.rpc('review_brand_application', {
      p_application_id: applicationId,
      p_action: action,
      p_notes: notes?.trim() || null,
    });

    if (error) {
      throw error;
    }

    return mapApplicationRow(data as BrandApplicationDbRow);
  },

  async getSignedDocumentUrl(storagePath: string): Promise<string | null> {
    const client = requireSupabaseClient();
    const { data, error } = await client.storage
      .from(BUCKET_NAME)
      .createSignedUrl(storagePath, 300);

    if (error || !data) {
      return null;
    }
    return data.signedUrl;
  },

  async getOwnedApprovedBrand(ownerId: string): Promise<ApprovedBrandProfile | null> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('brands')
      .select('*')
      .eq('owner_id', ownerId)
      .eq('status', 'approved')
      .maybeSingle();

    if (error || !data) {
      return null;
    }
    return mapApprovedBrandRow(data as ApprovedBrandDbRow);
  },

  async listApprovedBrandsForAdmin(): Promise<ApprovedBrandProfile[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('brands')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return ((data ?? []) as ApprovedBrandDbRow[]).map(mapApprovedBrandRow);
  },
};
