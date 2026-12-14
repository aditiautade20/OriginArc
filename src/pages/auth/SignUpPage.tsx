import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Button, OriginArcLogo, SectionHeading } from '@/components/common';
import { AlertBanner } from '@/components/feedback';
import { FormField, PasswordField } from '@/components/forms';
import { PageContainer } from '@/components/layout';
import { ROUTES } from '@/constants';
import { useAuth, useDocumentTitle } from '@/hooks';
import {
  PASSWORD_RULES,
  validateEmailAddress,
  validatePasswordStrength,
  validatePhoneNumber,
} from '@/utils';

export function SignUpPage() {
  useDocumentTitle('Create Customer Account');
  const { user, profile, isConfigured, isLoading, signUp } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isLoading && user && profile) {
    if (profile.role === 'customer') {
      return <Navigate to={ROUTES.customer.account} replace />;
    }
    return <Navigate to={ROUTES.public.home} replace />;
  }

  function validateForm(): boolean {
    const errors: Record<string, string> = {};

    if (!fullName.trim()) {
      errors.fullName = 'Full name is required.';
    }

    const emailErr = validateEmailAddress(email);
    if (emailErr) errors.email = emailErr;

    const phoneErr = validatePhoneNumber(phone);
    if (phoneErr) errors.phone = phoneErr;

    const pwdErr = validatePasswordStrength(password);
    if (pwdErr) errors.password = pwdErr;

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (!acceptedTerms) {
      errors.terms = 'Please accept the Terms and Conditions and Privacy Policy to continue.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setConfirmationMessage(null);

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signUp({
        fullName,
        email,
        phone,
        password,
      });

      if (result.needsEmailVerification) {
        setConfirmationMessage(
          `Your OriginArc account has been created for ${email.trim()}. Please check your inbox and verify your email address before signing in.`,
        );
      } else {
        setConfirmationMessage(
          'Your OriginArc customer account is active. Redirecting to your account...',
        );
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'We could not create your account right now. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageContainer className="py-12 sm:py-16 lg:py-20">
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-12 lg:items-start">
        {/* Left: Editorial Context */}
        <div className="border border-stone-border bg-sand/55 p-8 sm:p-10 lg:col-span-5">
          <OriginArcLogo size="md" subtitle="Customer Membership" />
          <h1
            id="main-content"
            tabIndex={-1}
            className="mt-6 font-serif text-4xl font-medium leading-tight text-forest"
          >
            Thoughtful Wardrobe Access.
          </h1>
          <p className="mt-4 font-sans text-sm leading-relaxed text-stone-muted">
            Create an OriginArc customer account to manage your saved Indian delivery addresses,
            curate your circular wishlist, and track verified orders.
          </p>

          <ul className="mt-8 space-y-3 border-t border-stone-border pt-6 font-sans text-xs text-forest">
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-terracotta" aria-hidden="true" />
              <span>Save India-ready delivery addresses for seamless direct checkout.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-terracotta" aria-hidden="true" />
              <span>Bookmark artisanal and agri-waste pieces into your personal wishlist.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-terracotta" aria-hidden="true" />
              <span>
                Are you a sustainable fashion label?{' '}
                <Link to={ROUTES.public.becomeAPartner} className="underline hover:text-terracotta">
                  Apply as a Brand Partner
                </Link>
                .
              </span>
            </li>
          </ul>
        </div>

        {/* Right: Customer Sign Up Form */}
        <div className="border border-stone-border bg-surface p-6 sm:p-10 lg:col-span-7">
          <SectionHeading
            as="h2"
            eyebrow="Customer Registration"
            title="Create Account"
            description="Register your personal customer profile. Brand and admin roles are provisioned separately."
          />

          {!isConfigured && (
            <AlertBanner
              tone="warning"
              className="mt-6"
              title="Supabase authentication is not configured yet"
              description={
                <span>
                  Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to{' '}
                  <code>.env.local</code> and apply the migrations in{' '}
                  <code>supabase/migrations/</code> to activate live sign-up.
                </span>
              }
            />
          )}

          {submitError && (
            <AlertBanner
              tone="error"
              className="mt-6"
              title="Registration Notice"
              description={submitError}
            />
          )}

          {confirmationMessage && (
            <div
              role="status"
              className="mt-6 flex items-start gap-3 border border-status-success/40 bg-status-success/5 p-4 text-sm text-forest"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-status-success" aria-hidden="true" />
              <div>
                <p className="font-medium">Registration Received</p>
                <p className="mt-1 text-xs leading-relaxed text-stone-muted">
                  {confirmationMessage}
                </p>
                <Link
                  to={ROUTES.auth.login}
                  className="mt-3 inline-block font-sans text-xs font-medium uppercase tracking-wideLabel text-forest underline hover:text-terracotta"
                >
                  Proceed to Sign In
                </Link>
              </div>
            </div>
          )}

          <form noValidate onSubmit={(e) => void handleSubmit(e)} className="mt-7 space-y-5">
            <FormField
              label="Full Name"
              name="full-name"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={fieldErrors.fullName}
              placeholder="Aarav Sharma"
            />

            <div className="grid gap-5 sm:grid-cols-2">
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

              <FormField
                label="Phone Number"
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                hint="10-digit Indian mobile or international number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={fieldErrors.phone}
                placeholder="+91 98765 43210"
              />
            </div>

            <div className="space-y-2">
              <PasswordField
                label="Password"
                name="new-password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={fieldErrors.password}
              />
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1 pt-1 font-sans text-[0.7rem]">
                {PASSWORD_RULES.map((rule) => {
                  const satisfied = rule.test(password);
                  return (
                    <li
                      key={rule.id}
                      className={satisfied ? 'text-status-success font-medium' : 'text-stone-muted'}
                    >
                      {satisfied ? '✓ ' : '· '}
                      {rule.label}
                    </li>
                  );
                })}
              </ul>
            </div>

            <PasswordField
              label="Confirm Password"
              name="confirm-password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={fieldErrors.confirmPassword}
            />

            <div className="space-y-1.5 pt-1">
              <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-stone-muted">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-forest"
                />
                <span>
                  I agree to the OriginArc{' '}
                  <Link
                    to={ROUTES.public.terms}
                    className="font-medium text-forest underline hover:text-terracotta"
                  >
                    Terms and Conditions
                  </Link>{' '}
                  and{' '}
                  <Link
                    to={ROUTES.public.privacyPolicy}
                    className="font-medium text-forest underline hover:text-terracotta"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {fieldErrors.terms && (
                <p className="font-sans text-xs text-status-danger">{fieldErrors.terms}</p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </Button>

            <p className="text-center font-sans text-xs text-stone-muted">
              Already have an OriginArc account?{' '}
              <Link to={ROUTES.auth.login} className="font-medium text-forest underline hover:text-terracotta">
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </PageContainer>
  );
}
