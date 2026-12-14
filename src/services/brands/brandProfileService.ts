import type { BrandChangeRequestRecord, BrandFullProfile } from '@/types';
import { requireSupabaseClient } from '@/services/supabase/client';
import { brandApplicationService } from './brandApplicationService';

interface BrandFullDbRow {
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
  contact_name: string | null;
  business_email: string | null;
  phone: string | null;
  default_dispatch_time: string | null;
  default_packaging_details: string | null;
  notification_email_enabled: boolean | null;
  status: string;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

interface BrandChangeRequestDbRow {
  id: string;
  brand_id: string;
  submitted_by: string;
  requested_changes: Record<string, string | null>;
  status: BrandChangeRequestRecord['status'];
  admin_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  brands?: { name: string } | Array<{ name: string }> | null;
}

function mapBrandFullRow(row: BrandFullDbRow): BrandFullProfile {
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
    contactName: row.contact_name,
    businessEmail: row.business_email,
    phone: row.phone,
    defaultDispatchTime: row.default_dispatch_time,
    defaultPackagingDetails: row.default_packaging_details,
    notificationEmailEnabled: row.notification_email_enabled ?? true,
    status: row.status,
    approvedAt: row.approved_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapChangeRequestRow(row: BrandChangeRequestDbRow): BrandChangeRequestRecord {
  const brandRel = Array.isArray(row.brands) ? row.brands[0] : row.brands;
  return {
    id: row.id,
    brandId: row.brand_id,
    brandName: brandRel?.name,
    submittedBy: row.submitted_by,
    requestedChanges: row.requested_changes ?? {},
    status: row.status,
    adminNotes: row.admin_notes,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const brandProfileService = {
  async resolveBrandLogoDisplayUrl(logoValue: string | null | undefined): Promise<string | null> {
    if (!logoValue) return null;
    if (logoValue.startsWith('http://') || logoValue.startsWith('https://')) {
      return logoValue;
    }
    return brandApplicationService.getSignedDocumentUrl(logoValue);
  },

  async getOwnedFullBrandProfile(ownerId: string): Promise<BrandFullProfile | null> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('brands')
      .select('*')
      .eq('owner_id', ownerId)
      .eq('status', 'approved')
      .maybeSingle();

    if (error) throw error;
    return data ? mapBrandFullRow(data as BrandFullDbRow) : null;
  },

  async updateBrandStudioSettings(params: {
    brandId: string;
    defaultDispatchTime: string;
    defaultPackagingDetails: string;
    notificationEmailEnabled: boolean;
  }): Promise<BrandFullProfile> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('brands')
      .update({
        default_dispatch_time: params.defaultDispatchTime.trim() || null,
        default_packaging_details: params.defaultPackagingDetails.trim() || null,
        notification_email_enabled: params.notificationEmailEnabled,
      })
      .eq('id', params.brandId)
      .select('*')
      .single();

    if (error) throw error;
    return mapBrandFullRow(data as BrandFullDbRow);
  },

  async listBrandChangeRequests(brandId: string): Promise<BrandChangeRequestRecord[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('brand_profile_change_requests')
      .select('*')
      .eq('brand_id', brandId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return ((data ?? []) as BrandChangeRequestDbRow[]).map(mapChangeRequestRow);
  },

  async submitProfileChangeRequest(params: {
    brandId: string;
    submittedBy: string;
    requestedChanges: Record<string, string | null>;
  }): Promise<BrandChangeRequestRecord> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('brand_profile_change_requests')
      .insert({
        brand_id: params.brandId,
        submitted_by: params.submittedBy,
        requested_changes: params.requestedChanges,
        status: 'Pending',
      })
      .select('*')
      .single();

    if (error) throw error;
    return mapChangeRequestRow(data as BrandChangeRequestDbRow);
  },

  async listAllChangeRequestsForAdmin(): Promise<BrandChangeRequestRecord[]> {
    const client = requireSupabaseClient();
    const { data, error } = await client
      .from('brand_profile_change_requests')
      .select('*, brands(name)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return ((data ?? []) as BrandChangeRequestDbRow[]).map(mapChangeRequestRow);
  },

  async reviewChangeRequestForAdmin(
    requestId: string,
    action: 'approve' | 'reject',
    notes?: string,
  ): Promise<BrandChangeRequestRecord> {
    const client = requireSupabaseClient();
    const { data, error } = await client.rpc('review_brand_profile_change_request', {
      p_request_id: requestId,
      p_action: action,
      p_notes: notes?.trim() ? notes.trim() : null,
    });

    if (error) throw error;
    return mapChangeRequestRow(data as BrandChangeRequestDbRow);
  },
};
