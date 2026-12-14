import type { ReactNode } from 'react';
import { cn } from '@/utils';

export interface EditorialCardProps {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}

export function EditorialCard({
  children,
  className,
  interactive = false,
}: EditorialCardProps) {
  return (
    <article
      className={cn(
        'border border-stone-border bg-surface p-6 transition-colors duration-200 ease-editorial',
        interactive && 'hover:border-forest/50 hover:bg-sand/30',
        className,
      )}
    >
      {children}
    </article>
  );
}
