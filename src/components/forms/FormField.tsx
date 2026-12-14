import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils';

export interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
  children?: ReactNode;
}

export function FormField({
  label,
  hint,
  error,
  id,
  className,
  children,
  required,
  ...props
}: FormFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={fieldId}
        className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest"
      >
        {label}
        {required && (
          <span className="ml-1 text-terracotta" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {hint && (
        <p id={hintId} className="font-sans text-xs text-stone-muted">
          {hint}
        </p>
      )}
      {children !== undefined ? (
        children
      ) : (
        <input
          id={fieldId}
          aria-describedby={describedBy}
          aria-invalid={error ? 'true' : undefined}
          required={required}
          className={cn(
            'min-h-[2.75rem] border border-stone-border bg-surface px-3.5 py-2 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none',
            error && 'border-status-danger',
            className,
          )}
          {...props}
        />
      )}
      {error && (
        <p id={errorId} className="font-sans text-xs text-status-danger">
          {error}
        </p>
      )}
    </div>
  );
}
