import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw } from 'lucide-react';
import {
  BrandApplicationStatusBadge,
  Button,
  ButtonLink,
  OriginArcLogo,
  SectionHeading,
} from '@/components/common';
import { AlertBanner, EmptyState, PageLoader } from '@/components/feedback';
import { PageContainer } from '@/components/layout';
import { ROUTES } from '@/constants';
import { useAuth, useDocumentTitle } from '@/hooks';
import { brandApplicationService } from '@/services';
import type { BrandApplicationAuditLog, BrandApplicationRecord } from '@/types';
import { mapAuthErrorToFriendlyMessage } from '@/utils';

export function BrandApplicationStatusPage() {
  useDocumentTitle('Application Status');
  const { user, isConfigured, isLoading: authLoading, refreshProfile } = useAuth();

  const [applications, setApplications] = useState<BrandApplicationRecord[]>([]);
  const [auditLogsMap, setAuditLogsMap] = useState<
    Record<string, BrandApplicationAuditLog[]>
  >({});
  const [isFetching, setIsFetching] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [refFilter, setRefFilter] = useState('');

  const loadApplications = useCallback(async () => {
    if (!user || !isConfigured) return;
    setIsFetching(true);
    setFetchError(null);
    try {
      const list = await brandApplicationService.listMyApplications(user.id);
      setApplications(list);

      const logsEntries = await Promise.all(
        list.map(async (app) => {
          const logs = await brandApplicationService.listAuditLogs(app.id).catch(() => []);
          return [app.id, logs] as const;
        }),
      );
      setAuditLogsMap(Object.fromEntries(logsEntries));
    } catch (err) {
      setFetchError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsFetching(false);
    }
  }, [isConfigured, user]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  if (authLoading) {
    return <PageLoader label="Verifying applicant session" />;
  }

  const visibleApplications = refFilter.trim()
    ? applications.filter((app) =>
        app.applicationRef.toLowerCase().includes(refFilter.trim().toLowerCase()) ||
        app.brandName.toLowerCase().includes(refFilter.trim().toLowerCase()),
      )
    : applications;

  return (
    <PageContainer size="narrow" className="py-12 sm:py-16 lg:py-20">
      <div className="border-b border-stone-border pb-8">
        <div className="mb-4">
          <OriginArcLogo size="sm" asLink={false} subtitle="Applicant Portal" />
        </div>
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Application Tracking"
          title="Brand Application Status"
          description="Check the live review progress of your OriginArc brand application. Only applications owned by your signed-in account are accessible."
          actions={
            user && isConfigured ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  void refreshProfile();
                  void loadApplications();
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Refresh Status
              </Button>
            ) : undefined
          }
        />
      </div>

      {!isConfigured && (
        <AlertBanner
          tone="warning"
          className="mt-8"
          title="Supabase credentials not yet configured"
          description="Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to view live application status from Supabase."
        />
      )}

      {isConfigured && !user && (
        <div className="mt-8 border border-stone-border bg-surface p-8 text-center">
          <h2 className="font-serif text-2xl text-forest">Sign In to View Your Application</h2>
          <p className="mx-auto mt-2 max-w-md font-sans text-sm text-stone-muted">
            For privacy and Row Level Security protection, applicants must sign in with the account
            used to submit their brand application.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to={ROUTES.auth.login}
              state={{ from: { pathname: ROUTES.public.brandApplicationStatus } }}
              className="inline-flex min-h-[2.75rem] items-center justify-center border border-forest bg-forest px-6 font-sans text-xs font-medium uppercase tracking-wideLabel text-alabaster"
            >
              Sign In
            </Link>
            <ButtonLink to={ROUTES.public.brandApply} variant="secondary">
              Apply as a Brand
            </ButtonLink>
          </div>
        </div>
      )}

      {fetchError && (
        <AlertBanner
          tone="error"
          className="mt-6"
          title="Status Lookup Notice"
          description={fetchError}
        />
      )}

      {isConfigured && user && (
        <div className="mt-8 space-y-6">
          {applications.length > 1 && (
            <div>
              <label
                htmlFor="filter-app-ref"
                className="block font-sans text-xs font-medium uppercase tracking-wideLabel text-forest"
              >
                Filter by Reference Number or Brand Name
              </label>
              <input
                id="filter-app-ref"
                type="search"
                value={refFilter}
                onChange={(e) => setRefFilter(e.target.value)}
                placeholder="e.g. OA-BR-..."
                className="mt-1.5 min-h-[2.75rem] w-full max-w-sm border border-stone-border bg-surface px-3.5 font-sans text-sm text-forest focus:border-forest focus:outline-none"
              />
            </div>
          )}

          {isFetching ? (
            <p className="font-sans text-sm text-stone-muted">Loading your application...</p>
          ) : visibleApplications.length === 0 ? (
            <EmptyState
              eyebrow="No Applications Found"
              title="You have not submitted a brand application yet"
              description="Submit your brand dossier to begin OriginArc's sustainability and editorial onboarding review."
              action={
                <ButtonLink to={ROUTES.public.brandApply} variant="primary">
                  Apply as a Brand
                </ButtonLink>
              }
            />
          ) : (
            <div className="space-y-6">
              {visibleApplications.map((app) => {
                const logs = auditLogsMap[app.id] ?? [];
                return (
                  <article
                    key={app.id}
                    className="space-y-5 border border-stone-border bg-surface p-6 sm:p-8"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-border pb-4">
                      <div>
                        <p className="font-mono text-xs font-semibold uppercase tracking-wide text-terracotta">
                          Reference: {app.applicationRef}
                        </p>
                        <h2 className="mt-1 font-serif text-3xl text-forest">{app.brandName}</h2>
                        <p className="mt-1 font-sans text-xs text-stone-muted">
                          Submitted on {new Date(app.createdAt).toLocaleDateString('en-IN')} ·{' '}
                          {app.brandCategory}
                        </p>
                      </div>
                      <BrandApplicationStatusBadge status={app.status} />
                    </div>

                    {app.status === 'More Information Required' && app.infoRequestedMessage && (
                      <AlertBanner
                        tone="warning"
                        title="Additional Information Requested by OriginArc"
                        description={app.infoRequestedMessage}
                      />
                    )}

                    {app.status === 'Rejected' && app.rejectionReason && (
                      <AlertBanner
                        tone="error"
                        title="Application Decision Feedback"
                        description={app.rejectionReason}
                      />
                    )}

                    {app.adminFeedback &&
                      app.status !== 'Rejected' &&
                      app.status !== 'More Information Required' && (
                        <AlertBanner
                          tone={app.status === 'Approved' ? 'success' : 'info'}
                          title="Owner Review Feedback"
                          description={app.adminFeedback}
                        />
                      )}

                    {app.status === 'Approved' ? (
                      <div className="flex flex-wrap items-center justify-between gap-4 border border-forest/20 bg-sand/50 p-5">
                        <div>
                          <p className="font-serif text-xl text-forest">
                            Your brand partner account is active.
                          </p>
                          <p className="mt-1 font-sans text-xs text-stone-muted">
                            You now have access to the protected Brand Partner Studio.
                          </p>
                        </div>
                        <ButtonLink to={ROUTES.brand.dashboard} variant="primary">
                          Open Brand Dashboard
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </ButtonLink>
                      </div>
                    ) : (
                      <p className="font-sans text-xs text-stone-muted">
                        Brand Partner Dashboard access remains locked until your application status
                        becomes <strong>Approved</strong>.
                      </p>
                    )}

                    {logs.length > 0 && (
                      <div className="border-t border-stone-border pt-4">
                        <h3 className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-forest">
                          Review Timeline
                        </h3>
                        <ul className="mt-3 space-y-2 text-xs text-stone-muted">
                          {logs.map((log) => (
                            <li key={log.id} className="flex flex-wrap justify-between gap-2">
                              <span>
                                Status moved to <strong className="text-forest">{log.newStatus}</strong>
                                {log.notes ? ` — ${log.notes}` : ''}
                              </span>
                              <span>{new Date(log.createdAt).toLocaleString('en-IN')}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </PageContainer>
  );
}
