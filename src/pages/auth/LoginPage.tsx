import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { Button, OriginArcLogo, SectionHeading } from '@/components/common';
import { AlertBanner } from '@/components/feedback';
import { FormField, PasswordField } from '@/components/forms';
import { PageContainer } from '@/components/layout';
import { ROUTES } from '@/constants';
import { useAuth, useDocumentTitle } from '@/hooks';
import { validateEmailAddress } from '@/utils';

export function LoginPage() {
  useDocumentTitle('Sign In');
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const {
    user,
    profile,
    brand,
    hasPendingBrandApplication,
    sessionExpired,
    isConfigured,
    isLoading,
    error,
    signIn,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const requestedPath = (location.state as { from?: { pathname?: string } } | null)?.from
    ?.pathname;
  const expiredQuery = searchParams.get('reason') === 'session-expired';

  if (!isLoading && user && profile) {
    if (hasPendingBrandApplication) {
      return <Navigate to={ROUTES.auth.unauthorized} replace />;
    }
    if (profile.role === 'admin') {
      return <Navigate to={requestedPath?.startsWith('/admin') ? requestedPath : ROUTES.admin.dashboard} replace />;
    }
    if (profile.role === 'brand') {
      if (brand?.status !== 'approved') {
        return <Navigate to={ROUTES.auth.unauthorized} replace />;
      }
      return <Navigate to={requestedPath?.startsWith('/brand') ? requestedPath : ROUTES.brand.dashboard} replace />;
    }
    if (requestedPath && !requestedPath.startsWith('/admin') && !requestedPath.startsWith('/brand')) {
      return <Navigate to={requestedPath} replace />;
    }
    return <Navigate to={ROUTES.customer.account} replace />;
  }

  function validateForm(): boolean {
    const errors: Record<string, string> = {};
    const emailErr = validateEmailAddress(email);
    if (emailErr) errors.email = emailErr;
    if (!password) errors.password = 'Password is required.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await signIn({ email, password });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to sign in right now. Please verify your details.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageContainer className="py-12 sm:py-16 lg:py-20">
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-12 lg:items-start">
        <div className="border border-stone-border bg-sand/55 p-8 sm:p-10 lg:col-span-5">
          <OriginArcLogo size="md" subtitle="Transparent Fashion Portal" />
          <h1
            id="main-content"
            tabIndex={-1}
            className="mt-6 font-serif text-4xl font-medium leading-tight text-forest"
          >
            Welcome Back to OriginArc.
          </h1>
          <p className="mt-4 font-sans text-sm leading-relaxed text-stone-muted">
            Sign in to access your customer profile, saved Indian delivery addresses, wishlist, and
            order history — or return directly to browsing The Conscious Edit.
          </p>
          <div className="mt-8 border-t border-stone-border pt-6">
            <Link
              to={ROUTES.public.shop}
              className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest underline hover:text-terracotta"
            >
              Continue Shopping Without Signing In &rarr;
            </Link>
          </div>
        </div>

        <div className="border border-stone-border bg-surface p-6 sm:p-10 lg:col-span-7">
          <SectionHeading
            as="h2"
            eyebrow="Member Sign In"
            title="Sign In"
            description="Authenticate with your OriginArc email and password."
          />

          {!isConfigured && (
            <AlertBanner
              tone="warning"
              className="mt-6"
              title="Supabase credentials not yet configured"
              description={
                <span>
                  Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
                  <code>.env.local</code> to enable real authentication. No fake or demo login
                  bypass is used.
                </span>
              }
            />
          )}

          {(sessionExpired || expiredQuery) && (
            <AlertBanner
              tone="warning"
              className="mt-6"
              title="Session Expired"
              description="Your authentication session expired. Please sign in again to continue."
            />
          )}

          {(submitError || error) && (
            <AlertBanner
              tone="error"
              className="mt-6"
              title="Sign-In Notice"
              description={submitError ?? error}
            />
          )}

          <form noValidate onSubmit={(e) => void handleSubmit(e)} className="mt-7 space-y-5">
            <FormField
              label="Email Address"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              placeholder="you@example.com"
            />

            <PasswordField
              label="Password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
            />

            <div className="flex items-center justify-end">
              <Link
                to={ROUTES.auth.forgotPassword}
                className="font-sans text-xs font-medium text-stone-muted underline hover:text-forest"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing In...' : 'Sign In'}
            </Button>

            <p className="text-center font-sans text-xs text-stone-muted">
              New to OriginArc?{' '}
              <Link
                to={ROUTES.auth.signup}
                className="font-medium text-forest underline hover:text-terracotta"
              >
                Create a customer account
              </Link>
            </p>
          </form>
        </div>
      </div>
    </PageContainer>
  );
}
