import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Button, OriginArcLogo } from '@/components/common';
import { AlertBanner } from '@/components/feedback';
import { FormField, PasswordField } from '@/components/forms';
import { PageContainer } from '@/components/layout';
import { ROUTES } from '@/constants';
import { useAuth, useDocumentTitle } from '@/hooks';
import { authService, isSupabaseConfigured } from '@/services';
import { mapAuthErrorToFriendlyMessage } from '@/utils';

export function AdminLoginPage() {
  useDocumentTitle('Owner & Admin Sign In');
  const navigate = useNavigate();
  const location = useLocation();
  const { user, profile, refreshProfile } = useAuth();
  const configured = isSupabaseConfigured();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const searchParams = new URLSearchParams(location.search);
  const sessionExpiredReason = searchParams.get('reason') === 'session-expired';

  useEffect(() => {
    if (user && profile?.role === 'admin' && profile.accountStatus !== 'suspended') {
      navigate(ROUTES.admin.dashboard, { replace: true });
    }
  }, [navigate, profile?.accountStatus, profile?.role, user]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError('Supabase credentials are not configured in .env.local.');
      return;
    }

    if (!email.trim() || !password) {
      setError('Enter your administrator email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await authService.signInWithPassword({ email, password });
      const signedInUser = data.user;
      if (!signedInUser) {
        throw new Error('Authentication did not return a verified administrator session.');
      }

      const verifiedProfile = await authService.fetchProfile(signedInUser.id);
      if (!verifiedProfile || verifiedProfile.role !== 'admin') {
        await authService.signOut();
        setError(
          'Access denied. This portal is strictly restricted to verified OriginArc platform administrators.',
        );
        return;
      }

      if (verifiedProfile.accountStatus === 'suspended') {
        await authService.signOut();
        setError('This administrator account is currently suspended.');
        return;
      }

      await refreshProfile();
      navigate(ROUTES.admin.dashboard, { replace: true });
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageContainer className="py-12 sm:py-16 lg:py-24">
      <div className="mx-auto max-w-lg border border-stone-border bg-surface p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-border pb-6">
          <OriginArcLogo size="md" subtitle="Owner Governance Portal" />
          <span className="inline-flex shrink-0 items-center gap-1.5 border border-forest/20 bg-sand/60 px-2.5 py-1 font-sans text-[0.65rem] font-semibold uppercase tracking-editorial text-forest">
            <ShieldCheck className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
            Admin Only
          </span>
        </div>

        <div className="mt-6">
          <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
            Restricted Access
          </p>
          <h1 id="main-content" tabIndex={-1} className="mt-2 font-serif text-3xl text-forest sm:text-4xl">
            Owner Console Sign In
          </h1>
          <p className="mt-2 font-sans text-sm leading-relaxed text-stone-muted">
            Sign in with your privately provisioned OriginArc administrator credentials. Public
            administrator registration is disabled.
          </p>
        </div>

        {sessionExpiredReason && (
          <AlertBanner
            tone="warning"
            className="mt-5"
            title="Administrator Session Expired"
            description="Please authenticate again to access OriginArc governance controls."
          />
        )}

        {!configured && (
          <AlertBanner
            tone="warning"
            className="mt-5"
            title="Supabase credentials not yet configured"
            description="Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local and promote an owner profile row (`role = 'admin'`) directly in Supabase."
          />
        )}

        {error && (
          <AlertBanner tone="warning" className="mt-5" title="Sign In Restricted" description={error} />
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-5">
          <FormField id="admin-email" label="Administrator Email" required>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@originarc.example"
              className="min-h-[2.75rem] w-full border border-stone-border bg-alabaster px-3.5 py-2 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none"
            />
          </FormField>

          <PasswordField
            id="admin-password"
            label="Password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Verifying Credentials...' : 'Sign In to Owner Console'}
          </Button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-stone-border pt-5 font-sans text-xs text-stone-muted">
          <Link to={ROUTES.public.home} className="hover:text-forest hover:underline">
            &larr; Return to Public Storefront
          </Link>
          <Link to={ROUTES.auth.login} className="hover:text-forest hover:underline">
            Customer / Brand Sign In
          </Link>
        </div>
      </div>
    </PageContainer>
  );
}
