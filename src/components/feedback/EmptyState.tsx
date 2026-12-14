import type { ReactNode } from 'react';
import { cn } from '@/utils';

export interface EmptyStateProps {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  eyebrow = 'Foundation Placeholder',
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'border border-stone-border bg-surface px-6 py-12 text-center sm:px-10 sm:py-16',
        className,
      )}
    >
      <p className="font-sans text-xs font-medium uppercase tracking-editorial text-terracotta">
        {eyebrow}
      </p>
      <h2 className="mt-3 font-serif text-2xl text-forest sm:text-3xl">{title}</h2>
      <p className="mx-auto mt-3 max-w-xl font-sans text-sm leading-relaxed text-stone-muted">
        {description}
      </p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
