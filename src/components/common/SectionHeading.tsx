import type { ReactNode } from 'react';
import { cn } from '@/utils';

export interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  as?: 'h1' | 'h2' | 'h3';
  align?: 'left' | 'center';
  actions?: ReactNode;
  className?: string;
  headingId?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  as: HeadingTag = 'h2',
  align = 'left',
  actions,
  className,
  headingId,
}: SectionHeadingProps) {
  const isCentered = align === 'center';

  return (
    <div
      className={cn(
        'flex flex-col gap-4',
        isCentered ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between',
        className,
      )}
    >
      <div className={cn('max-w-2xl', isCentered && 'mx-auto')}>
        {eyebrow && (
          <p className="mb-2 font-sans text-xs font-medium uppercase tracking-editorial text-terracotta">
            {eyebrow}
          </p>
        )}
        <HeadingTag
          id={headingId}
          tabIndex={HeadingTag === 'h1' && headingId ? -1 : undefined}
          className={cn(
            'font-serif font-medium tracking-tight text-forest',
            HeadingTag === 'h1'
              ? 'text-4xl leading-[1.08] sm:text-5xl lg:text-6xl'
              : HeadingTag === 'h2'
                ? 'text-3xl leading-[1.15] sm:text-4xl'
                : 'text-2xl leading-[1.2]',
          )}
        >
          {title}
        </HeadingTag>
        {description && (
          <p className="mt-3 font-sans text-sm leading-relaxed text-stone-muted sm:text-base">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  );
}
