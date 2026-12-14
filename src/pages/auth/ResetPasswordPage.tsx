import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Button, OriginArcLogo, SectionHeading } from '@/components/common';
import { AlertBanner } from '@/components/feedback';
import { PasswordField } from '@/components/forms';
import { PageContainer } from '@/components/layout';
import { ROUTES } from '@/constants';
import { useAuth, useDocumentTitle } from '@/hooks';
import { validatePasswordStrength } from '@/utils';

export function ResetPasswordPage() {
  useDocumentTitle('Set New Password');
  const { user, isConfigured, updatePassword } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isUpdated, setIsUpdated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    const errors: Record<string, string> = {};

    const pwdErr = validatePasswordStrength(password);
    if (pwdErr) errors.password = pwdErr;
    if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      await updatePassword(password);
      setIsUpdated(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to update your password right now.',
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
          title="Set a New Password"
          description="Choose a strong new password for your OriginArc account."
        />

        {!isConfigured && (
          <AlertBanner
            tone="warning"
            className="mt-6"
            title="Supabase credentials not yet configured"
            description="Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to complete password recovery."
          />
        )}

        {isConfigured && !user && !isUpdated && (
          <AlertBanner
            tone="info"
            className="mt-6"
            title="Recovery Link Required"
            description="Open this page directly from the password reset link sent to your email address."
          />
        )}

        {submitError && (
          <AlertBanner
            tone="error"
            className="mt-6"
            title="Update Notice"
            description={submitError}
          />
        )}

        {isUpdated ? (
          <div
            role="status"
            className="mt-6 space-y-4 border border-status-success/40 bg-status-success/5 p-5 text-sm text-forest"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-status-success" aria-hidden="true" />
              <p className="font-medium">Your password has been updated.</p>
            </div>
            <Link
              to={ROUTES.customer.account}
              className="inline-block font-sans text-xs font-medium uppercase tracking-wideLabel text-forest underline"
            >
              Open My Account &rarr;
            </Link>
          </div>
        ) : (
          <form noValidate onSubmit={(e) => void handleSubmit(e)} className="mt-7 space-y-5">
            <PasswordField
              label="New Password"
              name="new-password"
              autoComplete="new-password"
              required
              disabled={!user || isSubmitting}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
            />

            <PasswordField
              label="Confirm New Password"
              name="confirm-new-password"
              autoComplete="new-password"
              required
              disabled={!user || isSubmitting}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={fieldErrors.confirmPassword}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={!user || isSubmitting}
            >
              {isSubmitting ? 'Updating Password...' : 'Update Password'}
            </Button>
          </form>
        )}
      </div>
    </PageContainer>
  );
}
