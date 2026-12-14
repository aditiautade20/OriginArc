import { ButtonLink, SectionHeading } from '@/components/common';
import { PageContainer } from '@/components/layout';
import { ROUTES } from '@/constants';
import { useAuth, useDocumentTitle } from '@/hooks';

export function UnauthorizedPage() {
  useDocumentTitle('Access Restricted');
  const { profile, brand, hasPendingBrandApplication, signOut } = useAuth();

  return (
    <PageContainer size="narrow" className="py-16 sm:py-24">
      <div className="border border-stone-border bg-surface p-8 sm:p-12">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Access Control"
          title={
            profile?.accountStatus === 'suspended'
              ? 'Account Temporarily Suspended'
              : hasPendingBrandApplication
                ? 'Brand Application Under Review'
                : 'Portal Access Restricted'
          }
          description={
            profile?.accountStatus === 'suspended'
              ? 'This OriginArc account is currently suspended by platform administration. Please contact OriginArc concierge for review.'
              : hasPendingBrandApplication
                ? 'Your brand application is currently pending owner review. Brand partner permissions and customer account dashboards remain separated until review is completed.'
                : 'You do not hold the required role or brand approval status for this OriginArc portal.'
          }
        />

        <div className="mt-6 space-y-2 border-t border-stone-border pt-6 text-sm text-stone-muted">
          <p>
            Current role: <strong className="text-forest">{profile?.role ?? 'Guest'}</strong>
          </p>
          {profile?.role === 'brand' && (
            <p>
              Brand approval status:{' '}
              <strong className="text-forest">{brand?.status ?? 'Pending approval'}</strong>
            </p>
          )}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink to={ROUTES.public.home} variant="primary">
            Return to Storefront
          </ButtonLink>
          {hasPendingBrandApplication && (
            <ButtonLink to={ROUTES.public.brandApplicationStatus} variant="secondary">
              View Brand Application Status
            </ButtonLink>
          )}
          {profile?.role === 'customer' && !hasPendingBrandApplication && (
            <ButtonLink to={ROUTES.customer.account} variant="secondary">
              Go to Customer Account
            </ButtonLink>
          )}
          {profile && (
            <button
              type="button"
              onClick={() => void signOut()}
              className="min-h-[2.75rem] border border-forest/30 px-6 py-3 font-sans text-xs font-medium uppercase tracking-wideLabel text-forest hover:bg-sand/60"
            >
              Sign Out
            </button>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
