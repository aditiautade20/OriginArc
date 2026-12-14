import { useId, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/utils';

export interface PasswordFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  hint?: string;
  error?: string;
}

export function PasswordField({
  label,
  hint,
  error,
  id,
  className,
  ...props
}: PasswordFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const [visible, setVisible] = useState(false);

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={fieldId}
        className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest"
      >
        {label}
      </label>
      {hint && (
        <p id={hintId} className="font-sans text-xs text-stone-muted">
          {hint}
        </p>
      )}
      <div className="relative">
        <input
          id={fieldId}
          type={visible ? 'text' : 'password'}
          aria-describedby={describedBy}
          aria-invalid={error ? 'true' : undefined}
          className={cn(
            'min-h-[2.75rem] w-full border border-stone-border bg-surface pl-3.5 pr-11 py-2 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none',
            error && 'border-status-danger',
            className,
          )}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          aria-pressed={visible}
          className="absolute right-1 top-1/2 inline-flex min-h-[2.25rem] min-w-[2.25rem] -translate-y-1/2 items-center justify-center text-stone-muted hover:text-forest"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {error && (
        <p id={errorId} className="font-sans text-xs text-status-danger">
          {error}
        </p>
      )}
    </div>
  );
}
