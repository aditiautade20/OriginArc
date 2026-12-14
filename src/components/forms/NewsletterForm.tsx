import { useId, useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/common';
import { cn } from '@/utils';

export interface NewsletterFormProps {
  variant?: 'editorial' | 'footer';
  className?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validated newsletter signup component.
 * Validates after user interaction/submit and honestly communicates
 * that persistence is not yet connected to a live mailing backend in Step 2.
 */
export function NewsletterForm({ variant = 'editorial', className }: NewsletterFormProps) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;

  const [email, setEmail] = useState('');
  const [hasInteracted, setHasInteracted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  function validate(value: string): string | null {
    const trimmed = value.trim();
    if (!trimmed) {
      return 'Please enter an email address.';
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      return 'Enter an email address in the format you@example.com.';
    }
    return null;
  }

  function handleBlur() {
    setHasInteracted(true);
    setErrorMessage(validate(email));
  }

  function handleChange(value: string) {
    setEmail(value);
    if (submittedEmail) {
      setSubmittedEmail(null);
    }
    if (hasInteracted) {
      setErrorMessage(validate(value));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHasInteracted(true);
    const validationError = validate(email);
    setErrorMessage(validationError);
    if (validationError) {
      document.getElementById(inputId)?.focus();
      return;
    }

    setSubmittedEmail(email.trim());
    setEmail('');
    setHasInteracted(false);
  }

  const describedBy = errorMessage ? `${hintId} ${errorId}` : hintId;

  return (
    <form noValidate onSubmit={handleSubmit} className={cn('space-y-3', className)}>
      <div>
        <label
          htmlFor={inputId}
          className={cn(
            'block font-sans text-xs font-medium uppercase tracking-wideLabel text-forest',
            variant === 'footer' && 'sr-only',
          )}
        >
          Email Address
        </label>
        <p
          id={hintId}
          className={cn(
            'font-sans text-xs text-stone-muted',
            variant === 'editorial' ? 'mt-1 mb-2' : 'mb-2',
          )}
        >
          Format: you@example.com
        </p>

        <div className={cn('flex flex-col gap-2.5', variant === 'editorial' ? 'sm:flex-row' : 'sm:flex-row')}>
          <input
            id={inputId}
            type="email"
            name="email"
            required
            autoComplete="email"
            value={email}
            onBlur={handleBlur}
            onChange={(e) => handleChange(e.target.value)}
            aria-invalid={errorMessage ? 'true' : 'false'}
            aria-describedby={describedBy}
            placeholder="you@example.com"
            className={cn(
              'min-h-[2.875rem] flex-1 border bg-surface px-4 font-sans text-sm text-forest placeholder:text-stone-subtle focus:outline-none',
              errorMessage
                ? 'border-status-danger focus:border-status-danger'
                : 'border-stone-border focus:border-forest',
            )}
          />
          <Button type="submit" variant="primary" size={variant === 'footer' ? 'sm' : 'md'}>
            Subscribe
          </Button>
        </div>

        {errorMessage && (
          <p id={errorId} role="alert" className="mt-2 font-sans text-xs text-status-danger">
            Error: {errorMessage}
          </p>
        )}
      </div>

      {submittedEmail && (
        <div
          role="status"
          className="flex items-start gap-2.5 border border-status-success/40 bg-surface px-4 py-3 text-xs text-forest"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-success" aria-hidden="true" />
          <p>
            <strong>Preview validated for {submittedEmail}.</strong> Newsletter storage will connect
            once the backend subscription endpoint is enabled in a later step.
          </p>
        </div>
      )}
    </form>
  );
}
