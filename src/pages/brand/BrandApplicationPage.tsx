import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileText, Upload } from 'lucide-react';
import {
  Badge,
  Button,
  ButtonLink,
  OriginArcLogo,
  SectionHeading,
} from '@/components/common';
import { AlertBanner } from '@/components/feedback';
import { FormField } from '@/components/forms';
import { PageContainer } from '@/components/layout';
import { ROUTES } from '@/constants';
import { useAuth, useDocumentTitle } from '@/hooks';
import {
  ALLOWED_CATALOGUE_TYPES,
  ALLOWED_CERTIFICATE_TYPES,
  ALLOWED_LOGO_TYPES,
  MAX_DOC_BYTES,
  MAX_LOGO_BYTES,
  brandApplicationService,
  validateUploadFile,
} from '@/services';
import {
  BRAND_PRIMARY_CATEGORIES,
  BRAND_PRODUCT_CATEGORY_OPTIONS,
  type BrandApplicationFormInput,
  type BrandApplicationRecord,
} from '@/types';
import {
  mapAuthErrorToFriendlyMessage,
  validateEmailAddress,
  validatePhoneNumber,
} from '@/utils';

const INITIAL_FORM: BrandApplicationFormInput = {
  brandName: '',
  logoFile: null,
  websiteUrl: '',
  instagramHandle: '',
  yearEstablished: '',
  brandDescription: '',
  brandCategory: '',
  country: 'India',
  city: '',
  contactName: '',
  businessEmail: '',
  phone: '',
  designation: '',
  productCategories: [],
  materialsUsed: '',
  manufacturingProcess: '',
  sustainabilityPractices: '',
  ethicalSourcing: '',
  certificationsClaimed: '',
  wasteManagement: '',
  endOfLifeApproach: '',
  cataloguePdfFile: null,
  certificateFiles: [],
  additionalMessage: '',
};

export function BrandApplicationPage() {
  useDocumentTitle('Brand Partner Application');
  const { user, profile, isConfigured } = useAuth();

  const [form, setForm] = useState<BrandApplicationFormInput>(() => ({
    ...INITIAL_FORM,
    contactName: profile?.fullName ?? '',
    businessEmail: profile?.email ?? '',
    phone: profile?.phone ?? '',
  }));

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedApp, setSubmittedApp] = useState<BrandApplicationRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function toggleProductCategory(category: string) {
    setForm((prev) => {
      const exists = prev.productCategories.includes(category);
      return {
        ...prev,
        productCategories: exists
          ? prev.productCategories.filter((c) => c !== category)
          : [...prev.productCategories, category],
      };
    });
  }

  function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setForm((prev) => ({ ...prev, logoFile: null }));
      return;
    }
    const err = validateUploadFile(file, ALLOWED_LOGO_TYPES, MAX_LOGO_BYTES, 'Brand logo');
    if (err) {
      setFieldErrors((prev) => ({ ...prev, logoFile: err }));
      event.target.value = '';
      return;
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.logoFile;
      return next;
    });
    setForm((prev) => ({ ...prev, logoFile: file }));
  }

  function handleCatalogueChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setForm((prev) => ({ ...prev, cataloguePdfFile: null }));
      return;
    }
    const err = validateUploadFile(
      file,
      ALLOWED_CATALOGUE_TYPES,
      MAX_DOC_BYTES,
      'Brand catalogue (PDF)',
    );
    if (err) {
      setFieldErrors((prev) => ({ ...prev, cataloguePdfFile: err }));
      event.target.value = '';
      return;
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.cataloguePdfFile;
      return next;
    });
    setForm((prev) => ({ ...prev, cataloguePdfFile: file }));
  }

  function handleCertificatesChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) {
      setForm((prev) => ({ ...prev, certificateFiles: [] }));
      return;
    }

    for (const file of files) {
      const err = validateUploadFile(
        file,
        ALLOWED_CERTIFICATE_TYPES,
        MAX_DOC_BYTES,
        file.name,
      );
      if (err) {
        setFieldErrors((prev) => ({ ...prev, certificateFiles: err }));
        event.target.value = '';
        return;
      }
    }

    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.certificateFiles;
      return next;
    });
    setForm((prev) => ({ ...prev, certificateFiles: files }));
  }

  function validateForm(): boolean {
    const errors: Record<string, string> = {};

    if (!form.brandName.trim()) errors.brandName = 'Brand name is required.';
    if (!form.brandCategory.trim()) errors.brandCategory = 'Please select a brand category.';
    if (!form.brandDescription.trim()) {
      errors.brandDescription = 'Brand description is required.';
    }
    if (!form.country.trim()) errors.country = 'Country is required.';
    if (!form.city.trim()) errors.city = 'City is required.';

    if (form.yearEstablished.trim()) {
      const yr = Number.parseInt(form.yearEstablished.trim(), 10);
      const maxYear = new Date().getFullYear();
      if (!Number.isFinite(yr) || yr < 1850 || yr > maxYear) {
        errors.yearEstablished = `Enter a valid year between 1850 and ${maxYear}.`;
      }
    }

    if (form.websiteUrl.trim()) {
      try {
        const parsed = new URL(
          form.websiteUrl.trim().startsWith('http')
            ? form.websiteUrl.trim()
            : `https://${form.websiteUrl.trim()}`,
        );
        if (!parsed.hostname.includes('.')) {
          errors.websiteUrl = 'Enter a valid website URL.';
        }
      } catch {
        errors.websiteUrl = 'Enter a valid website URL.';
      }
    }

    if (!form.contactName.trim()) errors.contactName = 'Contact person full name is required.';
    const emailErr = validateEmailAddress(form.businessEmail);
    if (emailErr) errors.businessEmail = emailErr;
    const phoneErr = validatePhoneNumber(form.phone);
    if (phoneErr) errors.phone = phoneErr;
    if (!form.designation.trim()) errors.designation = 'Designation is required.';

    if (form.productCategories.length === 0) {
      errors.productCategories = 'Select at least one product category.';
    }
    if (!form.materialsUsed.trim()) errors.materialsUsed = 'Please describe the materials used.';
    if (!form.manufacturingProcess.trim()) {
      errors.manufacturingProcess = 'Please describe your manufacturing process.';
    }
    if (!form.sustainabilityPractices.trim()) {
      errors.sustainabilityPractices = 'Please describe your sustainability practices.';
    }
    if (!form.ethicalSourcing.trim()) {
      errors.ethicalSourcing = 'Please provide ethical sourcing details.';
    }
    if (!form.wasteManagement.trim()) {
      errors.wasteManagement = 'Please describe waste management practices.';
    }
    if (!form.endOfLifeApproach.trim()) {
      errors.endOfLifeApproach = 'Please explain your product end-of-life approach.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    if (!validateForm()) {
      return;
    }

    if (!isConfigured) {
      setSubmitError(
        'Supabase is not configured yet. Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local and run the database migrations before submitting applications.',
      );
      return;
    }

    if (!user) {
      setSubmitError('Please sign in or create an OriginArc account first so we can securely bind your application to your account.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await brandApplicationService.submitApplication(user.id, form);
      setSubmittedApp(created);
    } catch (err) {
      setSubmitError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submittedApp) {
    return (
      <PageContainer size="narrow" className="py-14 sm:py-20">
        <div className="border border-stone-border bg-surface p-8 sm:p-12">
          <div className="flex items-center gap-3 text-status-success">
            <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span className="font-sans text-xs font-semibold uppercase tracking-editorial">
              Application Submitted
            </span>
          </div>

          <h1
            id="main-content"
            tabIndex={-1}
            className="mt-4 font-serif text-4xl font-medium text-forest"
          >
            Thank You, {submittedApp.brandName}.
          </h1>

          <p className="mt-3 font-sans text-sm leading-relaxed text-stone-muted">
            Your brand partner application has been saved with status{' '}
            <strong className="text-forest">{submittedApp.status}</strong>. Access to the Brand
            Partner Dashboard remains locked until OriginArc completes owner review and approves
            your application.
          </p>

          <div className="mt-7 border border-stone-border bg-sand/55 p-6">
            <p className="font-sans text-xs uppercase tracking-editorial text-terracotta">
              Unique Application Reference
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-forest">
              {submittedApp.applicationRef}
            </p>
            <p className="mt-2 font-sans text-xs text-stone-muted">
              Submitted on {new Date(submittedApp.createdAt).toLocaleString('en-IN')} · Status:{' '}
              <strong>{submittedApp.status}</strong>
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to={ROUTES.public.brandApplicationStatus} variant="primary">
              Track Application Status
            </ButtonLink>
            <ButtonLink to={ROUTES.public.home} variant="secondary">
              Return to OriginArc Home
            </ButtonLink>
          </div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer className="py-12 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-4xl">
        <div className="border-b border-stone-border pb-8">
          <div className="mb-4">
            <OriginArcLogo size="sm" asLink={false} subtitle="Partner Intake" />
          </div>
          <Badge tone="sand" className="mb-3">
            Curated Application · Owner Reviewed
          </Badge>
          <SectionHeading
            as="h1"
            headingId="main-content"
            eyebrow="Brand Partner Application"
            title="Apply to Join OriginArc"
            description="Provide accurate brand, contact, material provenance, and sustainability details. Certifications are optional; any claimed certifications require verifiable supporting documentation."
          />
        </div>

        {!isConfigured && (
          <AlertBanner
            tone="warning"
            className="mt-6"
            title="Supabase credentials not configured"
            description={
              <span>
                Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
                <code>.env.local</code> and apply <code>0003_brand_applications_and_approval.sql</code>{' '}
                to enable live application storage and document uploads.
              </span>
            }
          />
        )}

        {isConfigured && !user && (
          <AlertBanner
            tone="info"
            className="mt-6"
            title="Account Sign-In Required Before Submission"
            description={
              <div className="space-y-2">
                <p>
                  To protect your brand documents with Row Level Security and let you track
                  application updates securely, please sign in or create an account before
                  submitting.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Link
                    to={ROUTES.auth.login}
                    state={{ from: { pathname: ROUTES.public.brandApply } }}
                    className="font-medium text-forest underline hover:text-terracotta"
                  >
                    Sign In
                  </Link>
                  <Link
                    to={ROUTES.auth.signup}
                    className="font-medium text-terracotta underline hover:text-forest"
                  >
                    Create Account
                  </Link>
                </div>
              </div>
            }
          />
        )}

        {submitError && (
          <AlertBanner
            tone="error"
            className="mt-6"
            title="Submission Notice"
            description={submitError}
          />
        )}

        <form noValidate onSubmit={(e) => void handleSubmit(e)} className="mt-8 space-y-10">
          {/* 1. Brand Information */}
          <section className="space-y-5 border border-stone-border bg-surface p-6 sm:p-8">
            <div className="border-b border-stone-border pb-3">
              <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
                Section 01
              </p>
              <h2 className="mt-1 font-serif text-2xl text-forest">Brand Information</h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                label="Brand Name *"
                name="brand-name"
                required
                value={form.brandName}
                onChange={(e) => setForm((f) => ({ ...f, brandName: e.target.value }))}
                error={fieldErrors.brandName}
                placeholder="Atelier Earth"
              />

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="brand-category"
                  className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest"
                >
                  Brand Category *
                </label>
                <select
                  id="brand-category"
                  name="brand-category"
                  required
                  value={form.brandCategory}
                  onChange={(e) => setForm((f) => ({ ...f, brandCategory: e.target.value }))}
                  aria-invalid={fieldErrors.brandCategory ? 'true' : undefined}
                  className="min-h-[2.75rem] border border-stone-border bg-surface px-3.5 font-sans text-sm text-forest focus:border-forest focus:outline-none"
                >
                  <option value="">Select primary category</option>
                  {BRAND_PRIMARY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                {fieldErrors.brandCategory && (
                  <p className="font-sans text-xs text-status-danger">{fieldErrors.brandCategory}</p>
                )}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <FormField
                label="Country *"
                name="brand-country"
                required
                value={form.country}
                onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
                error={fieldErrors.country}
              />
              <FormField
                label="City *"
                name="brand-city"
                required
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                error={fieldErrors.city}
                placeholder="Jaipur"
              />
              <FormField
                label="Year Established"
                name="year-established"
                inputMode="numeric"
                value={form.yearEstablished}
                onChange={(e) => setForm((f) => ({ ...f, yearEstablished: e.target.value }))}
                error={fieldErrors.yearEstablished}
                placeholder="2021"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                label="Brand Website"
                name="brand-website"
                type="url"
                value={form.websiteUrl}
                onChange={(e) => setForm((f) => ({ ...f, websiteUrl: e.target.value }))}
                error={fieldErrors.websiteUrl}
                placeholder="https://yourbrand.com"
              />
              <FormField
                label="Instagram Profile"
                name="brand-instagram"
                value={form.instagramHandle}
                onChange={(e) => setForm((f) => ({ ...f, instagramHandle: e.target.value }))}
                placeholder="@yourbrand"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="brand-description"
                className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest"
              >
                Brand Description *
              </label>
              <textarea
                id="brand-description"
                rows={4}
                required
                value={form.brandDescription}
                onChange={(e) => setForm((f) => ({ ...f, brandDescription: e.target.value }))}
                placeholder="Describe your brand heritage, craft philosophy, and design direction..."
                className="border border-stone-border bg-surface p-3.5 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none"
              />
              {fieldErrors.brandDescription && (
                <p className="font-sans text-xs text-status-danger">
                  {fieldErrors.brandDescription}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="brand-logo-upload"
                className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest"
              >
                Brand Logo (PNG, JPG, or WebP · Max 2 MB)
              </label>
              <input
                id="brand-logo-upload"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoChange}
                className="border border-dashed border-stone-border bg-alabaster px-3.5 py-2.5 font-sans text-xs text-forest"
              />
              {form.logoFile && (
                <p className="font-sans text-xs text-forest">
                  Selected: <strong>{form.logoFile.name}</strong>
                </p>
              )}
              {fieldErrors.logoFile && (
                <p className="font-sans text-xs text-status-danger">{fieldErrors.logoFile}</p>
              )}
            </div>
          </section>

          {/* 2. Contact Information */}
          <section className="space-y-5 border border-stone-border bg-surface p-6 sm:p-8">
            <div className="border-b border-stone-border pb-3">
              <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
                Section 02
              </p>
              <h2 className="mt-1 font-serif text-2xl text-forest">Contact Information</h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                label="Contact Person Full Name *"
                name="contact-name"
                autoComplete="name"
                required
                value={form.contactName}
                onChange={(e) => setForm((f) => ({ ...f, contactName: e.target.value }))}
                error={fieldErrors.contactName}
              />
              <FormField
                label="Designation *"
                name="contact-designation"
                required
                value={form.designation}
                onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))}
                error={fieldErrors.designation}
                placeholder="Founder / Creative Director"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                label="Business Email *"
                name="business-email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                required
                value={form.businessEmail}
                onChange={(e) => setForm((f) => ({ ...f, businessEmail: e.target.value }))}
                error={fieldErrors.businessEmail}
                placeholder="studio@yourbrand.com"
              />
              <FormField
                label="Phone Number *"
                name="contact-phone"
                type="tel"
                autoComplete="tel"
                required
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                error={fieldErrors.phone}
                placeholder="+91 98765 43210"
              />
            </div>
          </section>

          {/* 3. Product & Sustainability Information */}
          <section className="space-y-5 border border-stone-border bg-surface p-6 sm:p-8">
            <div className="border-b border-stone-border pb-3">
              <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
                Section 03
              </p>
              <h2 className="mt-1 font-serif text-2xl text-forest">
                Product &amp; Sustainability Information
              </h2>
            </div>

            <fieldset className="space-y-2.5">
              <legend className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest">
                Product Categories *
              </legend>
              <div className="grid gap-2.5 pt-1 sm:grid-cols-2">
                {BRAND_PRODUCT_CATEGORY_OPTIONS.map((option) => {
                  const checked = form.productCategories.includes(option);
                  return (
                    <label
                      key={option}
                      className="flex cursor-pointer items-center gap-2.5 border border-stone-border bg-alabaster px-3.5 py-2.5 text-sm text-forest hover:border-forest"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleProductCategory(option)}
                        className="h-4 w-4 accent-forest"
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </div>
              {fieldErrors.productCategories && (
                <p className="font-sans text-xs text-status-danger">
                  {fieldErrors.productCategories}
                </p>
              )}
            </fieldset>

            {[
              {
                id: 'materials-used',
                label: 'Materials Used *',
                key: 'materialsUsed' as const,
                placeholder: 'Specify fibres (e.g., GOTS organic cotton, banana stem fibre, Piñatex, TENCEL, natural dyes)...',
              },
              {
                id: 'manufacturing-process',
                label: 'Manufacturing Process *',
                key: 'manufacturingProcess' as const,
                placeholder: 'Describe weaving, hand-block printing, cutting, or closed-loop production methods...',
              },
              {
                id: 'sustainability-practices',
                label: 'Sustainability Practices *',
                key: 'sustainabilityPractices' as const,
                placeholder: 'Detail water stewardship, low-impact dyes, energy usage, and plastic-free packaging...',
              },
              {
                id: 'ethical-sourcing',
                label: 'Ethical Sourcing Information *',
                key: 'ethicalSourcing' as const,
                placeholder: 'Describe artisan/mill partnerships, fair wages, and supply chain traceability...',
              },
              {
                id: 'waste-management',
                label: 'Waste Management Practices *',
                key: 'wasteManagement' as const,
                placeholder: 'Explain how cutting offcuts, water, and agricultural residues are managed...',
              },
              {
                id: 'end-of-life',
                label: 'Product End-of-Life Approach *',
                key: 'endOfLifeApproach' as const,
                placeholder: 'Describe garment repair, take-back, recycling, or composting considerations (and trim composition)...',
              },
            ].map((field) => (
              <div key={field.id} className="flex flex-col gap-1.5">
                <label
                  htmlFor={field.id}
                  className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest"
                >
                  {field.label}
                </label>
                <textarea
                  id={field.id}
                  rows={3}
                  required
                  value={form[field.key]}
                  onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
                  placeholder={field.placeholder}
                  className="border border-stone-border bg-surface p-3.5 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none"
                />
                {fieldErrors[field.key] && (
                  <p className="font-sans text-xs text-status-danger">
                    {fieldErrors[field.key]}
                  </p>
                )}
              </div>
            ))}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="certifications-claimed"
                className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest"
              >
                Certifications (Optional — if any)
              </label>
              <p className="font-sans text-xs text-stone-muted">
                Certifications are not mandatory. Any listed certifications will only be displayed
                on OriginArc after supporting documentation is uploaded and verified by our team.
              </p>
              <input
                id="certifications-claimed"
                type="text"
                value={form.certificationsClaimed}
                onChange={(e) => setForm((f) => ({ ...f, certificationsClaimed: e.target.value }))}
                placeholder="e.g., GOTS, OEKO-TEX Standard 100, Cradle to Cradle"
                className="min-h-[2.75rem] border border-stone-border bg-surface px-3.5 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none"
              />
            </div>
          </section>

          {/* 4. Additional Information & Documents */}
          <section className="space-y-5 border border-stone-border bg-surface p-6 sm:p-8">
            <div className="border-b border-stone-border pb-3">
              <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
                Section 04
              </p>
              <h2 className="mt-1 font-serif text-2xl text-forest">
                Documents &amp; Additional Information
              </h2>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="catalogue-pdf"
                  className="inline-flex items-center gap-2 font-sans text-xs font-medium uppercase tracking-wideLabel text-forest"
                >
                  <FileText className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
                  Upload Brand Catalogue (PDF · Max 10 MB)
                </label>
                <input
                  id="catalogue-pdf"
                  type="file"
                  accept="application/pdf"
                  onChange={handleCatalogueChange}
                  className="border border-dashed border-stone-border bg-alabaster px-3.5 py-2.5 font-sans text-xs text-forest"
                />
                {form.cataloguePdfFile && (
                  <p className="font-sans text-xs text-forest">
                    Selected: <strong>{form.cataloguePdfFile.name}</strong>
                  </p>
                )}
                {fieldErrors.cataloguePdfFile && (
                  <p className="font-sans text-xs text-status-danger">
                    {fieldErrors.cataloguePdfFile}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="certificates-upload"
                  className="inline-flex items-center gap-2 font-sans text-xs font-medium uppercase tracking-wideLabel text-forest"
                >
                  <Upload className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
                  Upload Relevant Certificates (Multiple PDF / Image · Max 10 MB each)
                </label>
                <input
                  id="certificates-upload"
                  type="file"
                  multiple
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  onChange={handleCertificatesChange}
                  className="border border-dashed border-stone-border bg-alabaster px-3.5 py-2.5 font-sans text-xs text-forest"
                />
                {form.certificateFiles.length > 0 && (
                  <ul className="space-y-1 font-sans text-xs text-forest">
                    {form.certificateFiles.map((file) => (
                      <li key={file.name}>• {file.name}</li>
                    ))}
                  </ul>
                )}
                {fieldErrors.certificateFiles && (
                  <p className="font-sans text-xs text-status-danger">
                    {fieldErrors.certificateFiles}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="additional-message"
                className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest"
              >
                Additional Message to OriginArc (Optional)
              </label>
              <textarea
                id="additional-message"
                rows={3}
                value={form.additionalMessage}
                onChange={(e) => setForm((f) => ({ ...f, additionalMessage: e.target.value }))}
                placeholder="Share anything else about your upcoming seasonal collections or circularity roadmap..."
                className="border border-stone-border bg-surface p-3.5 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none"
              />
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-stone-border pt-6">
            <p className="font-sans text-xs text-stone-muted">
              Submitting creates a <strong>Pending</strong> application reviewed manually by
              OriginArc.
            </p>
            <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting Application...' : 'Submit Brand Application'}
            </Button>
          </div>
        </form>
      </div>
    </PageContainer>
  );
}
