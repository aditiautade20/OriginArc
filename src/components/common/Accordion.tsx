import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils';

export interface AccordionItem {
  id: string;
  title: string;
  subtitle?: string;
  content: React.ReactNode;
  defaultOpen?: boolean;
}

export interface AccordionProps {
  items: AccordionItem[];
  className?: string;
  label?: string;
}

/**
 * Accessible native <details>/<summary> accordion without headings inside <summary>,
 * keeping text discoverable via browser Find-in-Page and keyboard navigation.
 */
export function Accordion({ items, className, label }: AccordionProps) {
  return (
    <div aria-label={label} className={cn('divide-y divide-stone-border border-y border-stone-border', className)}>
      {items.map((item) => (
        <details key={item.id} open={item.defaultOpen} className="group bg-surface">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-sand/35 [&::-webkit-details-marker]:hidden">
            <div className="flex items-center gap-3">
              <ChevronDown
                className="h-4 w-4 shrink-0 -rotate-90 text-terracotta transition-transform duration-200 group-open:rotate-0"
                aria-hidden="true"
              />
              <div>
                <span className="font-serif text-xl font-medium text-forest">
                  {item.title}
                </span>
                {item.subtitle && (
                  <span className="mt-0.5 block font-sans text-xs text-stone-muted">
                    {item.subtitle}
                  </span>
                )}
              </div>
            </div>
          </summary>
          <div className="border-t border-stone-border/60 bg-alabaster/60 px-5 py-5 text-sm leading-relaxed text-stone-muted sm:px-8">
            {item.content}
          </div>
        </details>
      ))}
    </div>
  );
}
