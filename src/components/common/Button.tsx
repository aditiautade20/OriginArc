import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '@/utils';

type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface SharedButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'border border-forest bg-forest text-alabaster hover:bg-forest-light',
  secondary:
    'border border-forest/30 bg-transparent text-forest hover:border-forest hover:bg-sand/60',
  accent:
    'border border-terracotta bg-terracotta text-alabaster hover:bg-terracotta-dark hover:border-terracotta-dark',
  ghost:
    'border border-transparent bg-transparent text-forest hover:bg-sand/70',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[2.25rem] px-4 py-2 text-xs tracking-[0.1em]',
  md: 'min-h-[2.75rem] px-6 py-3 text-xs tracking-[0.12em]',
  lg: 'min-h-[3.125rem] px-8 py-3.5 text-xs tracking-[0.14em]',
};

const baseClasses =
  'inline-flex items-center justify-center gap-2 font-sans font-medium uppercase transition-colors duration-200 ease-editorial disabled:cursor-not-allowed disabled:opacity-50';

export type ButtonProps = SharedButtonProps &
  ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(baseClasses, variantClasses[variant], sizeClasses[size], className)}
      {...props}
    >
      {children}
    </button>
  );
}

export type ButtonLinkProps = SharedButtonProps & LinkProps;

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={cn(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        'no-underline',
        className,
      )}
      {...props}
    >
      {children}
    </Link>
  );
}
