import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Pencil, Search, ShieldAlert } from 'lucide-react';
import { Badge, Button, SectionHeading } from '@/components/common';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { FormField } from '@/components/forms';
import { ModalDialog } from '@/components/modals';
import { ROUTES } from '@/constants';
import { useDocumentTitle } from '@/hooks';
import { adminService, brandProfileService, isSupabaseConfigured } from '@/services';
import type { AdminBrandOverviewRecord, BrandChangeRequestRecord } from '@/types';
import { mapAuthErrorToFriendlyMessage } from '@/utils';

const STATUS_BADGE_TONE: Record<
  AdminBrandOverviewRecord['status'],
  'forest' | 'warning' | 'sand'
> = {
  approved: 'forest',
  suspended: 'warning',
  rejected: 'warning',
  pending: 'sand',
};

export function AdminBrandsPage() {
  useDocumentTitle('Brand Management');
  const configured = isSupabaseConfigured();

  const [brands, setBrands] = useState<AdminBrandOverviewRecord[]>([]);
  const [logoMap, setLogoMap] = useState<Record<string, string | null>>({});
  const [changeRequests, setChangeRequests] = useState<BrandChangeRequestRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminBrandOverviewRecord['status']>('all');

  const [isLoading, setIsLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const [selectedBrand, setSelectedBrand] = useState<AdminBrandOverviewRecord | null>(null);
  const [editTarget, setEditTarget] = useState<AdminBrandOverviewRecord | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    category: '',
    city: '',
    originCountry: '',
    websiteUrl: '',
    instagramHandle: '',
    description: '',
    contactName: '',
    businessEmail: '',
    phone: '',
    sustainabilitySummary: '',
  });
  const [statusNote, setStatusNote] = useState('');

  const loadBrandsData = useCallback(async () => {
    if (!configured) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const [brandList, reqList] = await Promise.all([
        adminService.listAllBrandsForAdmin(),
        brandProfileService.listAllChangeRequestsForAdmin().catch(() => []),
      ]);
      setBrands(brandList);
      setChangeRequests(reqList);

      const logos: Record<string, string | null> = {};
      await Promise.all(
        brandList.map(async (b) => {
          logos[b.id] = await brandProfileService
            .resolveBrandLogoDisplayUrl(b.logoUrl)
            .catch(() => null);
        }),
      );
      setLogoMap(logos);
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [configured]);

  useEffect(() => {
    void loadBrandsData();
  }, [loadBrandsData]);

  const filteredBrands = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return brands.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (query) {
        const hay = `${b.name} ${b.contactName ?? ''} ${b.businessEmail ?? ''} ${b.category ?? ''} ${b.city ?? ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [brands, searchTerm, statusFilter]);

  async function handleStatusChange(
    brand: AdminBrandOverviewRecord,
    nextStatus: 'approved' | 'suspended' | 'rejected',
  ) {
    setActingId(brand.id);
    setError(null);
    setNotice(null);
    try {
      await adminService.manageBrandStatus(brand.id, nextStatus, statusNote);
      setNotice(
        `Brand "${brand.name}" status updated to "${nextStatus}". ${
          nextStatus === 'suspended'
            ? 'Partner studio access and published visibility have been locked.'
            : ''
        }`,
      );
      setStatusNote('');
      await loadBrandsData();
      if (selectedBrand?.id === brand.id) {
        setSelectedBrand((prev) => (prev ? { ...prev, status: nextStatus } : null));
      }
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setActingId(null);
    }
  }

  function openEditBrand(brand: AdminBrandOverviewRecord) {
    setEditTarget(brand);
    setEditForm({
      name: brand.name,
      category: brand.category ?? '',
      city: brand.city ?? '',
      originCountry: brand.originCountry ?? '',
      websiteUrl: brand.websiteUrl ?? '',
      instagramHandle: brand.instagramHandle ?? '',
      description: brand.description ?? '',
      contactName: brand.contactName ?? '',
      businessEmail: brand.businessEmail ?? '',
      phone: brand.phone ?? '',
      sustainabilitySummary: brand.sustainabilitySummary ?? '',
    });
  }

  async function handleSaveBrandEdit(e: FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setActingId(editTarget.id);
    setError(null);
    try {
      await adminService.updateBrandByAdmin(editTarget.id, editForm);
      setNotice(`Brand "${editForm.name}" updated and recorded in audit logs.`);
      setEditTarget(null);
      await loadBrandsData();
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setActingId(null);
    }
  }

  async function handleReviewBrandChange(requestId: string, action: 'approve' | 'reject') {
    setActingId(requestId);
    setError(null);
    setNotice(null);
    try {
      await brandProfileService.reviewChangeRequestForAdmin(requestId, action);
      setNotice(
        action === 'approve'
          ? 'Brand profile change request approved and applied.'
          : 'Brand profile change request rejected.',
      );
      await loadBrandsData();
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setActingId(null);
    }
  }

  return (
    <div className="space-y-10">
      <div className="border-b border-stone-border pb-6">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Partner Governance"
          title="Brand Management"
          description="Inspect brand partners, verify certifications, edit brand details, suspend or reactivate partner studio access, and review identity change requests."
        />
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to manage partner brands."
        />
      )}

      {notice && <AlertBanner tone="success" title="Governance Updated" description={notice} />}
      {error && <AlertBanner tone="warning" title="Notice" description={error} />}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-4 border border-stone-border bg-surface p-5 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <label htmlFor="admin-brands-search" className="sr-only">
            Search brands
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-muted"
            aria-hidden="true"
          />
          <input
            id="admin-brands-search"
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search brand, contact, email, or city..."
            className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster pl-9 pr-3 font-sans text-sm text-forest"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Brand status filter">
          {(['all', 'approved', 'suspended', 'pending', 'rejected'] as const).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(status)}
                className={`min-h-[2.25rem] border px-3 font-sans text-xs capitalize transition-colors ${
                  active
                    ? 'border-forest bg-forest text-alabaster'
                    : 'border-stone-border bg-alabaster text-forest hover:border-forest'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>
      </div>

      {/* Brands Table */}
      {isLoading ? (
        <div className="border border-stone-border bg-surface p-10 text-center font-sans text-sm text-stone-muted">
          Loading marketplace brands...
        </div>
      ) : filteredBrands.length === 0 ? (
        <EmptyState
          eyebrow="Brand Roster"
          title="No partner brands match the current filter"
          description="Approved brand records provisioned from Brand Applications appear here."
        />
      ) : (
        <div className="overflow-x-auto border border-stone-border bg-surface">
          <table className="w-full min-w-[60rem] border-collapse text-left">
            <thead>
              <tr className="border-b border-stone-border bg-sand/40 font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-forest">
                <th className="px-4 py-3">Brand</th>
                <th className="px-4 py-3">Contact &amp; Email</th>
                <th className="px-4 py-3">Location &amp; Category</th>
                <th className="px-4 py-3">Application Date</th>
                <th className="px-4 py-3">Products</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/70 font-sans text-sm">
              {filteredBrands.map((brand) => {
                const resolvedLogo = logoMap[brand.id];
                return (
                  <tr key={brand.id} className="hover:bg-alabaster/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden border border-stone-border bg-alabaster">
                          {resolvedLogo ? (
                            <img
                              src={resolvedLogo}
                              alt={`${brand.name} logo`}
                              className="h-full w-full object-contain p-0.5"
                            />
                          ) : (
                            <span className="font-serif text-base font-semibold text-forest">
                              {brand.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-serif text-base font-medium text-forest">
                            {brand.name}
                          </p>
                          <span className="font-mono text-[0.65rem] text-stone-subtle">
                            /{brand.slug}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="block font-medium text-forest">
                        {brand.contactName ?? '—'}
                      </span>
                      <span className="text-stone-muted">{brand.businessEmail ?? '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="block text-forest">
                        {[brand.city, brand.originCountry].filter(Boolean).join(', ') || '—'}
                      </span>
                      <span className="text-stone-muted">{brand.category ?? '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-muted">
                      {brand.applicationDate
                        ? new Date(brand.applicationDate).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : new Date(brand.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium tabular-nums text-forest">
                      {brand.productCount}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_BADGE_TONE[brand.status]}>{brand.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedBrand(brand)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Details</span>
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => openEditBrand(brand)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Brand Profile Change Requests Queue */}
      {changeRequests.length > 0 && (
        <section className="space-y-4 border-t border-stone-border pt-8">
          <SectionHeading
            as="h2"
            eyebrow="Identity Governance"
            title="Brand Profile Change Requests"
            description="Review requested updates to brand names, logos, descriptions, or sustainability disclosures."
          />
          <div className="space-y-4">
            {changeRequests.map((req) => (
              <article key={req.id} className="border border-stone-border bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-xl text-forest">
                      {req.brandName ?? 'Brand Partner'}
                    </h3>
                    <p className="font-sans text-xs text-stone-muted">
                      Submitted{' '}
                      {new Date(req.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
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
                </div>

                <pre className="mt-3 max-h-40 overflow-auto bg-alabaster p-3 font-mono text-[0.7rem] text-forest">
                  {JSON.stringify(req.requestedChanges, null, 2)}
                </pre>

                {req.status === 'Pending' && (
                  <div className="mt-4 flex flex-wrap justify-end gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={actingId === req.id}
                      onClick={() => void handleReviewBrandChange(req.id, 'reject')}
                    >
                      Decline
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={actingId === req.id}
                      onClick={() => void handleReviewBrandChange(req.id, 'approve')}
                    >
                      Approve &amp; Apply Changes
                    </Button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Brand Details & Governance Modal */}
      <ModalDialog
        isOpen={Boolean(selectedBrand)}
        onClose={() => setSelectedBrand(null)}
        title={selectedBrand?.name ?? 'Brand Governance'}
        subtitle={
          selectedBrand
            ? `${selectedBrand.category ?? 'Sustainable Brand'} · Status: ${selectedBrand.status}`
            : undefined
        }
        className="w-[min(94dvw,56rem)]"
      >
        {selectedBrand && (
          <div className="space-y-6 text-xs">
            <div className="grid gap-4 border-b border-stone-border pb-4 sm:grid-cols-2">
              <div>
                <p className="uppercase tracking-wideLabel text-stone-muted">Contact Person</p>
                <p className="mt-1 text-sm font-medium text-forest">
                  {selectedBrand.contactName ?? '—'}
                </p>
                <p className="text-stone-muted">{selectedBrand.businessEmail ?? '—'}</p>
                <p className="text-stone-muted">{selectedBrand.phone ?? '—'}</p>
              </div>
              <div>
                <p className="uppercase tracking-wideLabel text-stone-muted">Storefront Links</p>
                <p className="mt-1 text-forest">
                  {selectedBrand.websiteUrl || 'No website provided'} ·{' '}
                  {selectedBrand.instagramHandle || 'No Instagram'}
                </p>
                <p className="mt-1 text-stone-muted">
                  Products: <strong>{selectedBrand.productCount}</strong> · Vendor Orders:{' '}
                  <strong>{selectedBrand.orderCount}</strong>
                </p>
                <div className="mt-2 flex flex-wrap gap-3">
                  <Link
                    to={`${ROUTES.admin.products}?brand=${selectedBrand.id}`}
                    className="font-medium text-terracotta hover:underline"
                  >
                    View Brand Products &rarr;
                  </Link>
                  <Link
                    to={`${ROUTES.admin.orders}?brand=${selectedBrand.id}`}
                    className="font-medium text-forest hover:underline"
                  >
                    View Brand Orders &rarr;
                  </Link>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <p className="font-semibold uppercase tracking-wideLabel text-stone-muted">
                  Brand Bio
                </p>
                <p className="mt-1 text-sm leading-relaxed text-forest">
                  {selectedBrand.description || '—'}
                </p>
              </div>
              <div>
                <p className="font-semibold uppercase tracking-wideLabel text-stone-muted">
                  Sustainability Summary
                </p>
                <p className="mt-1 leading-relaxed text-stone-muted">
                  {selectedBrand.sustainabilitySummary || '—'}
                </p>
              </div>
              <div>
                <p className="font-semibold uppercase tracking-wideLabel text-stone-muted">
                  Submitted Certifications Claim
                </p>
                <p className="mt-1 text-forest">
                  {selectedBrand.certificationsClaimed || 'None claimed during application'}
                </p>
              </div>
            </div>

            <div className="space-y-3 border-t border-stone-border pt-4">
              <label
                htmlFor="brand-gov-note"
                className="flex items-center gap-1.5 font-semibold uppercase tracking-wideLabel text-forest"
              >
                <ShieldAlert className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
                Governance Reason / Audit Note
              </label>
              <input
                id="brand-gov-note"
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Reason for suspension, reactivation, or status adjustment..."
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              />
              <div className="flex flex-wrap justify-end gap-2">
                {selectedBrand.status !== 'approved' && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={actingId === selectedBrand.id}
                    onClick={() => void handleStatusChange(selectedBrand, 'approved')}
                  >
                    {selectedBrand.status === 'suspended' ? 'Reactivate Brand' : 'Approve Brand'}
                  </Button>
                )}
                {selectedBrand.status !== 'suspended' && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={actingId === selectedBrand.id}
                    onClick={() => void handleStatusChange(selectedBrand, 'suspended')}
                  >
                    Suspend Brand
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Edit Brand Modal */}
      <ModalDialog
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Edit Brand: ${editTarget?.name ?? ''}`}
        subtitle="Changes are logged to admin_audit_logs"
      >
        <form onSubmit={(e) => void handleSaveBrandEdit(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="eb-name" label="Brand Name" required>
              <input
                id="eb-name"
                type="text"
                required
                value={editForm.name}
                onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              />
            </FormField>
            <FormField id="eb-category" label="Category">
              <input
                id="eb-category"
                type="text"
                value={editForm.category}
                onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              />
            </FormField>
            <FormField id="eb-city" label="City">
              <input
                id="eb-city"
                type="text"
                value={editForm.city}
                onChange={(e) => setEditForm((p) => ({ ...p, city: e.target.value }))}
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              />
            </FormField>
            <FormField id="eb-country" label="Country">
              <input
                id="eb-country"
                type="text"
                value={editForm.originCountry}
                onChange={(e) => setEditForm((p) => ({ ...p, originCountry: e.target.value }))}
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              />
            </FormField>
          </div>
          <FormField id="eb-desc" label="Description">
            <textarea
              id="eb-desc"
              rows={3}
              value={editForm.description}
              onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full border border-stone-border bg-alabaster p-3 text-sm text-forest"
            />
          </FormField>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={actingId === editTarget?.id}>
              Save Brand Details
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
