import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Send } from 'lucide-react';
import { Badge, Button, SectionHeading } from '@/components/common';
import { AlertBanner } from '@/components/feedback';
import { FormField } from '@/components/forms';
import { useAuth, useDocumentTitle } from '@/hooks';
import {
  brandProfileService,
  isSupabaseConfigured,
  productService,
  validateProductImageFile,
} from '@/services';
import type { BrandChangeRequestRecord, BrandFullProfile } from '@/types';
import { mapAuthErrorToFriendlyMessage } from '@/utils';

const inputCls =
  'min-h-[2.75rem] w-full border border-stone-border bg-alabaster px-3.5 py-2 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none';
const textareaCls =
  'w-full border border-stone-border bg-alabaster px-3.5 py-2.5 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none';

export function BrandProfilePage() {
  useDocumentTitle('Brand Profile');
  const { user, brand } = useAuth();
  const configured = isSupabaseConfigured();

  const [profileData, setProfileData] = useState<BrandFullProfile | null>(null);
  const [resolvedLogoUrl, setResolvedLogoUrl] = useState<string | null>(null);
  const [changeRequests, setChangeRequests] = useState<BrandChangeRequestRecord[]>([]);

  const [name, setName] = useState('');
  const [logoUrlValue, setLogoUrlValue] = useState('');
  const [description, setDescription] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [city, setCity] = useState('');
  const [originCountry, setOriginCountry] = useState('');
  const [contactName, setContactName] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [materialsSummary, setMaterialsSummary] = useState('');
  const [sustainabilitySummary, setSustainabilitySummary] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadBrandProfile = useCallback(async () => {
    if (!configured || !user?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const fullBrand = await brandProfileService.getOwnedFullBrandProfile(user.id);
      if (fullBrand) {
        setProfileData(fullBrand);
        setName(fullBrand.name);
        setLogoUrlValue(fullBrand.logoUrl ?? '');
        setDescription(fullBrand.description ?? '');
        setWebsiteUrl(fullBrand.websiteUrl ?? '');
        setInstagramHandle(fullBrand.instagramHandle ?? '');
        setCity(fullBrand.city ?? '');
        setOriginCountry(fullBrand.originCountry ?? '');
        setContactName(fullBrand.contactName ?? '');
        setBusinessEmail(fullBrand.businessEmail ?? '');
        setPhone(fullBrand.phone ?? '');
        setMaterialsSummary(fullBrand.materialsSummary ?? '');
        setSustainabilitySummary(fullBrand.sustainabilitySummary ?? '');

        const [displayLogo, requests] = await Promise.all([
          brandProfileService.resolveBrandLogoDisplayUrl(fullBrand.logoUrl),
          brandProfileService.listBrandChangeRequests(fullBrand.id),
        ]);
        setResolvedLogoUrl(displayLogo);
        setChangeRequests(requests);
      }
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [configured, user?.id]);

  useEffect(() => {
    void loadBrandProfile();
  }, [loadBrandProfile]);

  async function handleLogoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !user?.id || !configured) return;

    const validationError = validateProductImageFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsUploadingLogo(true);
    setError(null);
    try {
      const uploaded = await productService.uploadProductMediaFile(
        user.id,
        file,
        'brand-logo',
      );
      setLogoUrlValue(uploaded.publicUrl);
      setResolvedLogoUrl(uploaded.publicUrl);
      setSuccessMsg(
        'Logo uploaded cleanly. Submit the profile update form below to send your new logo for Owner/Admin approval.',
      );
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsUploadingLogo(false);
      event.target.value = '';
    }
  }

  async function handleSubmitChangeRequest(e: FormEvent) {
    e.preventDefault();
    if (!configured || !user?.id || !(profileData?.id ?? brand?.id)) return;

    const targetBrandId = profileData?.id ?? brand?.id;
    if (!targetBrandId) return;

    setIsSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await brandProfileService.submitProfileChangeRequest({
        brandId: targetBrandId,
        submittedBy: user.id,
        requestedChanges: {
          name: name.trim(),
          logo_url: logoUrlValue.trim() || null,
          description: description.trim(),
          website_url: websiteUrl.trim() || null,
          instagram_handle: instagramHandle.trim() || null,
          city: city.trim(),
          origin_country: originCountry.trim(),
          contact_name: contactName.trim() || null,
          business_email: businessEmail.trim() || null,
          phone: phone.trim() || null,
          materials_summary: materialsSummary.trim(),
          sustainability_summary: sustainabilitySummary.trim(),
        },
      });
      setSuccessMsg(
        'Brand profile update request submitted. An OriginArc owner/admin must approve identity and verification changes before they appear on the public storefront.',
      );
      await loadBrandProfile();
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-stone-border pb-6">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Atelier Identity"
          title="Brand Profile"
          description="Inspect your verified brand profile or submit identity, logo, location, contact, and sustainability updates for OriginArc owner approval."
        />
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to manage your brand profile."
        />
      )}

      <AlertBanner
        tone="info"
        title="Governance & Verification Safeguard"
        description="Important changes to your public brand name, logo, description, location, or sustainability disclosures are reviewed by an OriginArc owner before going live on public brand pages."
      />

      {successMsg && <AlertBanner tone="success" title="Submitted" description={successMsg} />}
      {error && <AlertBanner tone="warning" title="Profile Notice" description={error} />}

      {isLoading ? (
        <div className="border border-stone-border bg-surface p-10 text-center font-sans text-sm text-stone-muted">
          Loading brand profile...
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleSubmitChangeRequest(e)}
            className="space-y-6 border border-stone-border bg-surface p-6 lg:col-span-8"
          >
            {/* Brand Logo + Core Identity */}
            <div className="flex flex-col gap-4 border-b border-stone-border pb-5 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden border border-stone-border bg-alabaster">
                {resolvedLogoUrl ? (
                  <img
                    src={resolvedLogoUrl}
                    alt={`${name || 'Brand'} logo`}
                    className="h-full w-full object-contain p-1.5"
                  />
                ) : (
                  <span className="font-serif text-3xl text-forest">
                    {(name || 'B').charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="space-y-2">
                <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-forest">
                  Brand Logo
                </p>
                <label className="inline-flex min-h-[2.35rem] cursor-pointer items-center gap-2 border border-stone-border bg-alabaster px-3.5 font-sans text-xs font-medium text-forest hover:border-forest">
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <span>{isUploadingLogo ? 'Uploading...' : 'Upload Replacement Logo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleLogoUpload(e)}
                    disabled={isUploadingLogo || !configured}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <FormField id="bp-name" label="Brand Name" required>
                <input
                  id="bp-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputCls}
                />
              </FormField>

              <FormField id="bp-website" label="Website">
                <input
                  id="bp-website"
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://yourbrand.com"
                  className={inputCls}
                />
              </FormField>

              <FormField id="bp-instagram" label="Instagram">
                <input
                  id="bp-instagram"
                  type="text"
                  value={instagramHandle}
                  onChange={(e) => setInstagramHandle(e.target.value)}
                  placeholder="@yourbrand"
                  className={inputCls}
                />
              </FormField>

              <FormField id="bp-city" label="City">
                <input
                  id="bp-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className={inputCls}
                />
              </FormField>

              <FormField id="bp-country" label="Country">
                <input
                  id="bp-country"
                  type="text"
                  value={originCountry}
                  onChange={(e) => setOriginCountry(e.target.value)}
                  className={inputCls}
                />
              </FormField>

              <FormField id="bp-contact-name" label="Primary Contact Name">
                <input
                  id="bp-contact-name"
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className={inputCls}
                />
              </FormField>

              <FormField id="bp-email" label="Business Contact Email">
                <input
                  id="bp-email"
                  type="email"
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  className={inputCls}
                />
              </FormField>

              <FormField id="bp-phone" label="Contact Phone">
                <input
                  id="bp-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputCls}
                />
              </FormField>
            </div>

            <FormField id="bp-description" label="Brand Description">
              <textarea
                id="bp-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={textareaCls}
              />
            </FormField>

            <FormField id="bp-materials" label="Materials Summary">
              <textarea
                id="bp-materials"
                rows={3}
                value={materialsSummary}
                onChange={(e) => setMaterialsSummary(e.target.value)}
                className={textareaCls}
              />
            </FormField>

            <FormField id="bp-sustainability" label="Sustainability Information">
              <textarea
                id="bp-sustainability"
                rows={3}
                value={sustainabilitySummary}
                onChange={(e) => setSustainabilitySummary(e.target.value)}
                className={textareaCls}
              />
            </FormField>

            <div className="flex justify-end border-t border-stone-border pt-4">
              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting || !configured}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isSubmitting
                    ? 'Submitting Request...'
                    : 'Submit Profile Update for Approval'}
                </span>
              </Button>
            </div>
          </form>

          {/* Submitted Change Requests Log */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="border border-stone-border bg-surface p-5">
              <h2 className="font-serif text-xl text-forest">Profile Change Requests</h2>
              <p className="mt-1 font-sans text-xs text-stone-muted">
                Track owner review status for requested brand profile changes.
              </p>

              {changeRequests.length === 0 ? (
                <p className="mt-4 border-t border-stone-border pt-4 font-sans text-xs text-stone-muted">
                  No profile change requests submitted yet.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-stone-border border-t border-stone-border">
                  {changeRequests.map((req) => (
                    <li key={req.id} className="space-y-1.5 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          tone={
                            req.status === 'Approved'
                              ? 'forest'
                              : req.status === 'Rejected'
                                ? 'warning'
                                : 'sand'
                          }
                        >
                          {req.status}
                        </Badge>
                        <span className="font-sans text-[0.7rem] text-stone-subtle">
                          {new Date(req.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                      </div>
                      <p className="font-sans text-xs text-forest">
                        Requested update to{' '}
                        {req.requestedChanges.name || 'brand identity details'}
                      </p>
                      {req.adminNotes && (
                        <p className="font-sans text-xs text-stone-muted">
                          Owner note: {req.adminNotes}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
