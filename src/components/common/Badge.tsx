import type { ReactNode } from 'react';
import { cn } from '@/utils';

type BadgeTone = 'neutral' | 'sand' | 'forest' | 'terracotta' | 'warning';

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'border-stone-border bg-surface text-stone-muted',
  sand: 'border-stone-border bg-sand text-forest',
  forest: 'border-forest/20 bg-forest text-alabaster',
  terracotta: 'border-terracotta/30 bg-terracotta/10 text-terracotta-dark',
  warning: 'border-status-warning/30 bg-status-warning/10 text-status-warning',
};

export interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}

export function Badge({ children, tone = 'neutral', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center border px-2.5 py-0.5 font-sans text-[0.6875rem] font-medium uppercase tracking-[0.12em]',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
