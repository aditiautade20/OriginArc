import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  MessageSquare,
  Search,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  BrandApplicationStatusBadge,
  Button,
  SectionHeading,
} from '@/components/common';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { ModalDialog } from '@/components/modals';
import { brandApplicationService } from '@/services';
import {
  BRAND_APPLICATION_STATUSES,
  type BrandApplicationAuditLog,
  type BrandApplicationRecord,
  type BrandApplicationStatus,
  type BrandReviewAction,
} from '@/types';
import { cn, mapAuthErrorToFriendlyMessage } from '@/utils';

type StatusFilter = BrandApplicationStatus | 'All';

export function AdminBrandApplicationsPage() {
  const [applications, setApplications] = useState<BrandApplicationRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedApp, setSelectedApp] = useState<BrandApplicationRecord | null>(null);
  const [auditLogs, setAuditLogs] = useState<BrandApplicationAuditLog[]>([]);
  const [signedUrls, setSignedUrls] = useState<{
    logo?: string | null;
    catalogue?: string | null;
    certificates: Array<{ path: string; url: string | null }>;
  }>({ certificates: [] });

  const [reviewNotes, setReviewNotes] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [isActing, setIsActing] = useState(false);

  const loadApplications = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const list = await brandApplicationService.listAllApplicationsForAdmin({
        status: statusFilter,
        search: searchTerm,
      });
      setApplications(list);
    } catch (err) {
      setLoadError(mapAuthErrorToFriendlyMessage(err));
      setApplications([]);
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  async function openApplicationDetails(app: BrandApplicationRecord) {
    setSelectedApp(app);
    setReviewNotes('');
    setActionError(null);
    setActionSuccess(null);
    setAuditLogs([]);
    setSignedUrls({ certificates: [] });

    const [logs, logoUrl, catalogueUrl, certEntries] = await Promise.all([
      brandApplicationService.listAuditLogs(app.id).catch(() => []),
      app.logoPath
        ? brandApplicationService.getSignedDocumentUrl(app.logoPath)
        : Promise.resolve(null),
      app.cataloguePdfPath
        ? brandApplicationService.getSignedDocumentUrl(app.cataloguePdfPath)
        : Promise.resolve(null),
      Promise.all(
        app.certificatePaths.map(async (path) => ({
          path,
          url: await brandApplicationService.getSignedDocumentUrl(path),
        })),
      ),
    ]);

    setAuditLogs(logs);
    setSignedUrls({
      logo: logoUrl,
      catalogue: catalogueUrl,
      certificates: certEntries,
    });
  }

  async function handleReviewAction(action: BrandReviewAction) {
    if (!selectedApp) return;
    setActionError(null);
    setActionSuccess(null);

    if ((action === 'reject' || action === 'request_more_info') && !reviewNotes.trim()) {
      setActionError(
        action === 'reject'
          ? 'Please enter a rejection reason before rejecting this application.'
          : 'Please enter a message explaining what additional information is required.',
      );
      return;
    }

    setIsActing(true);
    try {
      const updated = await brandApplicationService.reviewApplication(
        selectedApp.id,
        action,
        reviewNotes,
      );
      setSelectedApp(updated);
      setReviewNotes('');
      setActionSuccess(
        action === 'approve'
          ? `${updated.brandName} has been approved. Brand profile and Brand Partner access are now active.`
          : `Application status updated to "${updated.status}".`,
      );

      const logs = await brandApplicationService.listAuditLogs(updated.id).catch(() => []);
      setAuditLogs(logs);
      await loadApplications();
    } catch (err) {
      setActionError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsActing(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-stone-border pb-6">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Owner Governance"
          title="Brand Applications"
          description="Review prospective sustainable fashion houses, inspect uploaded sustainability documentation, and approve or request revisions."
        />
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-4 border border-stone-border bg-surface p-5">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter applications by status">
          {(['All', ...BRAND_APPLICATION_STATUSES] as StatusFilter[]).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(status)}
                className={cn(
                  'min-h-[2.25rem] border px-3.5 font-sans text-xs font-medium tracking-wide transition-colors',
                  active
                    ? 'border-forest bg-forest text-alabaster'
                    : 'border-stone-border bg-alabaster text-forest hover:border-forest',
                )}
              >
                {status}
              </button>
            );
          })}
        </div>

        <div className="relative max-w-md">
          <label htmlFor="admin-app-search" className="sr-only">
            Search by brand name or business email
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-muted"
            aria-hidden="true"
          />
          <input
            id="admin-app-search"
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by brand name or business email..."
            className="min-h-[2.65rem] w-full border border-stone-border bg-alabaster pl-10 pr-4 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none"
          />
        </div>
      </div>

      {loadError && (
        <AlertBanner tone="error" title="Applications Query Notice" description={loadError} />
      )}

      {isLoading ? (
        <p className="font-sans text-sm text-stone-muted">Loading brand applications...</p>
      ) : applications.length === 0 ? (
        <EmptyState
          eyebrow="Onboarding Queue"
          title="No matching brand applications"
          description="Submitted brand partner applications matching the selected filter will appear here."
        />
      ) : (
        <div className="overflow-x-auto border border-stone-border bg-surface">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">OriginArc brand partner applications</caption>
            <thead className="border-b border-stone-border bg-sand/50 font-sans text-[0.6875rem] uppercase tracking-editorial text-forest">
              <tr>
                <th scope="col" className="px-4 py-3.5">Brand Name</th>
                <th scope="col" className="px-4 py-3.5">Contact Person</th>
                <th scope="col" className="px-4 py-3.5">Email</th>
                <th scope="col" className="px-4 py-3.5">Category</th>
                <th scope="col" className="px-4 py-3.5">Submitted</th>
                <th scope="col" className="px-4 py-3.5">Status</th>
                <th scope="col" className="px-4 py-3.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border">
              {applications.map((app) => (
                <tr key={app.id} className="hover:bg-sand/20">
                  <td className="px-4 py-3.5">
                    <p className="font-serif text-lg font-medium text-forest">{app.brandName}</p>
                    <p className="font-mono text-[0.7rem] text-stone-muted">{app.applicationRef}</p>
                  </td>
                  <td className="px-4 py-3.5 text-forest">{app.contactName}</td>
                  <td className="px-4 py-3.5 text-stone-muted">{app.businessEmail}</td>
                  <td className="px-4 py-3.5 text-stone-muted">{app.brandCategory}</td>
                  <td className="px-4 py-3.5 text-stone-muted">
                    {new Date(app.createdAt).toLocaleDateString('en-IN')}
                  </td>
                  <td className="px-4 py-3.5">
                    <BrandApplicationStatusBadge status={app.status} />
                  </td>
                  <td className="px-4 py-3.5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => void openApplicationDetails(app)}
                    >
                      View Details
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Application Review Modal */}
      <ModalDialog
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title={selectedApp ? selectedApp.brandName : 'Application Details'}
        subtitle={
          selectedApp
            ? `Reference ${selectedApp.applicationRef} · Submitted ${new Date(selectedApp.createdAt).toLocaleString('en-IN')}`
            : undefined
        }
        className="w-[min(96dvw,64rem)]"
      >
        {selectedApp && (
          <div className="space-y-7 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-border pb-4">
              <BrandApplicationStatusBadge status={selectedApp.status} />
              <span className="font-sans text-xs text-stone-muted">
                {selectedApp.city}, {selectedApp.country}
                {selectedApp.yearEstablished ? ` · Est. ${selectedApp.yearEstablished}` : ''}
              </span>
            </div>

            {actionError && (
              <AlertBanner tone="error" title="Review Action Error" description={actionError} />
            )}
            {actionSuccess && (
              <AlertBanner tone="success" title="Review Recorded" description={actionSuccess} />
            )}

            {/* Brand & Contact Overview */}
            <div className="grid gap-6 md:grid-cols-2">
              <section className="space-y-2 border border-stone-border bg-surface p-4">
                <h3 className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                  Brand Information
                </h3>
                <p className="text-stone-muted">{selectedApp.brandDescription}</p>
                <dl className="grid grid-cols-2 gap-2 pt-2 text-xs">
                  <div>
                    <dt className="text-stone-subtle">Category</dt>
                    <dd className="font-medium text-forest">{selectedApp.brandCategory}</dd>
                  </div>
                  <div>
                    <dt className="text-stone-subtle">Website</dt>
                    <dd className="font-medium text-forest break-all">
                      {selectedApp.websiteUrl || 'Not provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-stone-subtle">Instagram</dt>
                    <dd className="font-medium text-forest">
                      {selectedApp.instagramHandle || 'Not provided'}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="space-y-2 border border-stone-border bg-surface p-4">
                <h3 className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                  Contact Information
                </h3>
                <dl className="space-y-1.5 text-xs">
                  <div>
                    <dt className="text-stone-subtle">Contact Person</dt>
                    <dd className="font-medium text-forest">
                      {selectedApp.contactName} ({selectedApp.designation})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-stone-subtle">Business Email</dt>
                    <dd className="font-medium text-forest">{selectedApp.businessEmail}</dd>
                  </div>
                  <div>
                    <dt className="text-stone-subtle">Phone</dt>
                    <dd className="font-medium text-forest">{selectedApp.phone}</dd>
                  </div>
                </dl>
              </section>
            </div>

            {/* Sustainability & Product Disclosures */}
            <section className="space-y-4 border border-stone-border bg-surface p-5">
              <h3 className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                Product &amp; Sustainability Disclosures
              </h3>

              <div>
                <p className="text-xs font-medium text-forest">Product Categories</p>
                <p className="mt-0.5 text-xs text-stone-muted">
                  {selectedApp.productCategories.join(', ') || 'None specified'}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { label: 'Materials Used', val: selectedApp.materialsUsed },
                  { label: 'Manufacturing Process', val: selectedApp.manufacturingProcess },
                  { label: 'Sustainability Practices', val: selectedApp.sustainabilityPractices },
                  { label: 'Ethical Sourcing', val: selectedApp.ethicalSourcing },
                  { label: 'Waste Management', val: selectedApp.wasteManagement },
                  { label: 'Product End-of-Life Approach', val: selectedApp.endOfLifeApproach },
                ].map((item) => (
                  <div key={item.label}>
                    <p className="text-xs font-medium text-forest">{item.label}</p>
                    <p className="mt-1 text-xs leading-relaxed text-stone-muted">{item.val}</p>
                  </div>
                ))}
              </div>

              <div>
                <p className="text-xs font-medium text-forest">
                  Claimed Certifications (Unverified Until Document Check)
                </p>
                <p className="mt-0.5 text-xs text-stone-muted">
                  {selectedApp.certificationsClaimed || 'None claimed'}
                </p>
              </div>

              {selectedApp.additionalMessage && (
                <div>
                  <p className="text-xs font-medium text-forest">Additional Message</p>
                  <p className="mt-0.5 text-xs text-stone-muted">{selectedApp.additionalMessage}</p>
                </div>
              )}
            </section>

            {/* Uploaded Documents */}
            <section className="space-y-3 border border-stone-border bg-surface p-5">
              <h3 className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                Uploaded Private Documents
              </h3>
              <div className="flex flex-wrap gap-3 text-xs">
                {signedUrls.logo ? (
                  <a
                    href={signedUrls.logo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-stone-border px-3 py-2 text-forest hover:border-forest"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    View Brand Logo
                  </a>
                ) : (
                  <span className="text-stone-subtle">No logo uploaded</span>
                )}

                {signedUrls.catalogue ? (
                  <a
                    href={signedUrls.catalogue}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-stone-border px-3 py-2 text-forest hover:border-forest"
                  >
                    <FileText className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
                    Open Brand Catalogue (PDF)
                  </a>
                ) : (
                  <span className="text-stone-subtle">No catalogue PDF uploaded</span>
                )}

                {signedUrls.certificates.map((cert, idx) =>
                  cert.url ? (
                    <a
                      key={cert.path}
                      href={cert.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 border border-stone-border px-3 py-2 text-forest hover:border-forest"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Certificate {idx + 1}
                    </a>
                  ) : null,
                )}
              </div>
            </section>

            {/* Owner Review Actions */}
            <section className="space-y-4 border border-forest/30 bg-sand/45 p-5">
              <h3 className="font-sans text-xs font-semibold uppercase tracking-editorial text-forest">
                Owner Review Actions
              </h3>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-review-notes"
                  className="font-sans text-xs font-medium text-forest"
                >
                  Review Note / Rejection Reason / Info Request Message
                </label>
                <textarea
                  id="admin-review-notes"
                  rows={3}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Required for Reject or Request More Information; optional welcome note for Approve..."
                  className="border border-stone-border bg-surface p-3 font-sans text-xs text-forest focus:border-forest focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={isActing}
                  onClick={() => void handleReviewAction('approve')}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Approve Brand
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isActing}
                  onClick={() => void handleReviewAction('mark_under_review')}
                >
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  Mark Under Review
                </Button>

                <Button
                  type="button"
                  variant="accent"
                  size="sm"
                  disabled={isActing}
                  onClick={() => void handleReviewAction('request_more_info')}
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  Request More Info
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isActing}
                  onClick={() => void handleReviewAction('reject')}
                  className="border border-status-danger/40 text-status-danger hover:bg-status-danger/10"
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Reject
                </Button>
              </div>
            </section>

            {/* Audit Trail */}
            {auditLogs.length > 0 && (
              <section className="border-t border-stone-border pt-4">
                <h3 className="font-sans text-xs font-semibold uppercase tracking-editorial text-forest">
                  Review Audit Trail
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-stone-muted">
                  {auditLogs.map((log) => (
                    <li key={log.id} className="flex flex-wrap justify-between gap-2">
                      <span>
                        <strong className="text-forest">{log.action}</strong> ({log.previousStatus ?? 'New'}{' '}
                        &rarr; {log.newStatus})
                        {log.notes ? `: ${log.notes}` : ''}
                      </span>
                      <span>{new Date(log.createdAt).toLocaleString('en-IN')}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
