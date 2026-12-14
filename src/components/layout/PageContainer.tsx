import type { ReactNode } from 'react';
import { cn } from '@/utils';

export interface PageContainerProps {
  children: ReactNode;
  className?: string;
  size?: 'default' | 'narrow';
}

export function PageContainer({
  children,
  className,
  size = 'default',
}: PageContainerProps) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-5 sm:px-8 lg:px-12',
        size === 'narrow' ? 'max-w-4xl' : 'max-w-editorial',
        className,
      )}
    >
      {children}
    </div>
  );
}
