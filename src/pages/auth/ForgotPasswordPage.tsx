import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Button, OriginArcLogo, SectionHeading } from '@/components/common';
import { AlertBanner } from '@/components/feedback';
import { FormField } from '@/components/forms';
import { PageContainer } from '@/components/layout';
import { ROUTES } from '@/constants';
import { useAuth, useDocumentTitle } from '@/hooks';
import { validateEmailAddress } from '@/utils';

export function ForgotPasswordPage() {
  useDocumentTitle('Reset Password');
  const { isConfigured, requestPasswordReset } = useAuth();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setIsSent(false);

    const validation = validateEmailAddress(email);
    setEmailError(validation);
    if (validation) return;

    setIsSubmitting(true);
    try {
      await requestPasswordReset(email);
      setIsSent(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to send password reset email right now.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageContainer size="narrow" className="py-14 sm:py-20">
      <div className="mx-auto max-w-md border border-stone-border bg-surface p-6 sm:p-10">
        <div className="mb-6">
          <OriginArcLogo size="sm" />
        </div>

        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Account Recovery"
          title="Forgot Password"
          description="Enter your registered email address and we will send a secure password reset link via Supabase Auth."
        />

        {!isConfigured && (
          <AlertBanner
            tone="warning"
            className="mt-6"
            title="Supabase credentials not yet configured"
            description="Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to send password reset emails."
          />
        )}

        {submitError && (
          <AlertBanner
            tone="error"
            className="mt-6"
            title="Reset Request Notice"
            description={submitError}
          />
        )}

        {isSent && (
          <div
            role="status"
            className="mt-6 flex items-start gap-3 border border-status-success/40 bg-status-success/5 p-4 text-sm text-forest"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-status-success" aria-hidden="true" />
            <div>
              <p className="font-medium">Reset Link Requested</p>
              <p className="mt-1 text-xs leading-relaxed text-stone-muted">
                If an OriginArc account exists for <strong>{email.trim()}</strong>, a password
                reset link has been dispatched to your inbox.
              </p>
            </div>
          </div>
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
            error={emailError ?? undefined}
            placeholder="you@example.com"
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Sending Reset Link...' : 'Send Reset Link'}
          </Button>

          <div className="flex items-center justify-between pt-1 font-sans text-xs text-stone-muted">
            <Link to={ROUTES.auth.login} className="underline hover:text-forest">
              &larr; Back to Sign In
            </Link>
            <Link to={ROUTES.auth.signup} className="underline hover:text-forest">
              Create Account
            </Link>
          </div>
        </form>
      </div>
    </PageContainer>
  );
}
