import { useCallback, useId, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/utils';

export interface CarouselProps {
  label: string;
  items: ReactNode[];
  itemLabels: string[];
  className?: string;
}

/**
 * Accessible horizontal scroll-snap carousel with Previous/Next controls,
 * slide markers, polite status announcements, and native touch swipe.
 */
export function Carousel({ label, items, itemLabels, className }: CarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const statusId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  const [announcement, setAnnouncement] = useState('');

  const scrollToSlide = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track) return;
      const clamped = (index + items.length) % items.length;
      const target = track.children[clamped] as HTMLElement | undefined;
      if (!target) return;

      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollTo({
        left: target.offsetLeft,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
      setActiveIndex(clamped);
      setAnnouncement(`Slide ${clamped + 1} of ${items.length}: ${itemLabels[clamped] ?? ''}`);
    },
    [items.length, itemLabels],
  );

  const handleScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const children = Array.from(track.children) as HTMLElement[];
    let closest = 0;
    let smallestDist = Number.POSITIVE_INFINITY;
    children.forEach((child, idx) => {
      const dist = Math.abs(child.offsetLeft - track.scrollLeft);
      if (dist < smallestDist) {
        smallestDist = dist;
        closest = idx;
      }
    });
    if (closest !== activeIndex) {
      setActiveIndex(closest);
    }
  }, [activeIndex]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      className={cn('space-y-5', className)}
    >
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => scrollToSlide(activeIndex - 1)}
          aria-label="Previous featured products"
          className="inline-flex min-h-[2.5rem] min-w-[2.5rem] items-center justify-center border border-stone-border bg-surface text-forest transition-colors hover:border-forest hover:bg-sand/50"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => scrollToSlide(activeIndex + 1)}
          aria-label="Next featured products"
          className="inline-flex min-h-[2.5rem] min-w-[2.5rem] items-center justify-center border border-stone-border bg-surface text-forest transition-colors hover:border-forest hover:bg-sand/50"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div
        ref={trackRef}
        tabIndex={0}
        role="group"
        aria-label="Product slides"
        onScroll={handleScroll}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto overscroll-x-contain pb-2 focus:outline-none"
      >
        {items.map((node, index) => (
          <div
            key={itemLabels[index] ?? index}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${items.length}`}
            className="w-[82%] shrink-0 snap-start sm:w-[46%] lg:w-[23.5%]"
          >
            {node}
          </div>
        ))}
      </div>

      <p id={statusId} className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </p>

      <nav aria-label="Choose a product slide" className="flex items-center justify-center gap-2">
        {items.map((_, index) => {
          const isCurrent = index === activeIndex;
          return (
            <button
              key={itemLabels[index] ?? index}
              type="button"
              onClick={() => scrollToSlide(index)}
              aria-label={`Show ${itemLabels[index] ?? `slide ${index + 1}`}`}
              aria-current={isCurrent ? 'true' : undefined}
              className="inline-flex min-h-[24px] min-w-[24px] items-center justify-center"
            >
              <span
                className={cn(
                  'block transition-all',
                  isCurrent ? 'h-1.5 w-6 bg-terracotta' : 'h-1.5 w-1.5 bg-stone-border hover:bg-forest/60',
                )}
              />
            </button>
          );
        })}
      </nav>
    </section>
  );
}
