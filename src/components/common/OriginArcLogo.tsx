import { Link } from 'react-router-dom';
import originArcLogomark from '@/assets/originarc-logomark.png';
import { ROUTES } from '@/constants';
import { cn } from '@/utils';

export interface OriginArcLogoProps {
  tone?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  asLink?: boolean;
  to?: string;
  subtitle?: string;
  logoSrc?: string;
  className?: string;
}

const imageSizeClasses: Record<NonNullable<OriginArcLogoProps['size']>, string> = {
  sm: 'h-7 w-7 sm:h-8 sm:w-8',
  md: 'h-8 w-8 sm:h-10 sm:w-10',
  lg: 'h-10 w-10 sm:h-12 sm:w-12',
};

const textSizeClasses: Record<NonNullable<OriginArcLogoProps['size']>, string> = {
  sm: 'text-[1.35rem] tracking-[0.02em]',
  md: 'text-[1.45rem] sm:text-[1.75rem] tracking-[0.02em]',
  lg: 'text-[1.85rem] sm:text-[2.15rem] tracking-[0.02em]',
};

/**
 * Single reusable OriginArc symbol + editable serif wordmark lockup used across
 * the Header, Footer, Auth, Customer, Brand, and Admin layouts.
 *
 * Displays the Deep Forest Green (#243328) graphical emblem on the left with
 * separate editable Cormorant Garamond "OriginArc" text immediately to its right.
 */
export function OriginArcLogo({
  tone = 'dark',
  size = 'md',
  asLink = true,
  to = ROUTES.public.home,
  subtitle,
  logoSrc = originArcLogomark,
  className,
}: OriginArcLogoProps) {
  const toneColor = tone === 'light' ? 'text-alabaster' : 'text-forest';

  const content = (
    <span className={cn('inline-flex shrink-0 items-center gap-2 sm:gap-2.5', className)}>
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center',
          tone === 'light' && 'border border-alabaster/20 bg-alabaster p-1',
        )}
      >
        <img
          src={logoSrc}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className={cn(
            'block shrink-0 object-contain select-none',
            imageSizeClasses[size],
          )}
        />
      </span>
      <span className="inline-flex flex-col justify-center leading-none">
        <span
          className={cn(
            'font-serif font-semibold leading-none whitespace-nowrap',
            textSizeClasses[size],
            toneColor,
          )}
        >
          OriginArc
        </span>
        {subtitle && (
          <span
            className={cn(
              'mt-1 font-sans text-[0.65rem] font-medium uppercase tracking-[0.18em]',
              tone === 'light' ? 'text-alabaster/75' : 'text-stone-muted',
            )}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );

  if (!asLink) {
    return content;
  }

  return (
    <Link
      to={to}
      aria-label="OriginArc homepage"
      className="inline-flex shrink-0 items-center no-underline transition-opacity duration-200 hover:opacity-85"
    >
      {content}
    </Link>
  );
}
