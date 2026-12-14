import { useState } from 'react';
import { cn } from '@/utils';

export interface EditorialImageProps {
  src: string;
  alt: string;
  fallbackLabel?: string;
  className?: string;
  imgClassName?: string;
  loading?: 'eager' | 'lazy';
}

/**
 * Reliable editorial image wrapper with built-in loading surface and
 * branded fallback placeholder if an asset fails to load.
 * Uses eager loading by default so horizontal carousels and mobile grids
 * never display blank unloaded boxes.
 */
export function EditorialImage({
  src,
  alt,
  fallbackLabel = 'OriginArc Editorial Visual',
  className,
  imgClassName,
  loading = 'eager',
}: EditorialImageProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackLabel}
        className={cn(
          'flex h-full w-full flex-col items-center justify-center bg-sand/70 p-6 text-center text-forest',
          className,
        )}
      >
        <span className="font-serif text-lg font-medium tracking-wide">OriginArc</span>
        <span className="mt-1.5 font-sans text-[0.6875rem] uppercase tracking-editorial text-stone-muted">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <div className={cn('relative h-full w-full bg-sand/40', className)}>
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-sand/60"
        />
      )}
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        className={cn(
          'h-full w-full object-cover object-center transition-opacity duration-300',
          isLoaded ? 'opacity-100' : 'opacity-100',
          imgClassName,
        )}
      />
    </div>
  );
}
