import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/utils';

export interface TabItem {
  id: string;
  label: string;
  panel: ReactNode;
}

export interface TabsProps {
  items: TabItem[];
  ariaLabel: string;
  className?: string;
}

/**
 * Accessible WAI-ARIA tabbed interface with keyboard arrow navigation
 * and a non-color-only active underline indicator.
 */
export function Tabs({ items, ariaLabel, className }: TabsProps) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? '');
  const baseId = useId();

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex = index;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % items.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + items.length) % items.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = items.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const nextItem = items[nextIndex];
    if (nextItem) {
      setActiveId(nextItem.id);
      document.getElementById(`${baseId}-tab-${nextItem.id}`)?.focus();
    }
  }

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex overflow-x-auto border-b border-stone-border"
      >
        {items.map((item, index) => {
          const isSelected = item.id === activeId;
          return (
            <button
              key={item.id}
              id={`${baseId}-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveId(item.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={cn(
                'relative shrink-0 px-5 py-3.5 font-sans text-xs font-medium uppercase tracking-wideLabel transition-colors',
                isSelected
                  ? 'text-forest after:absolute after:inset-x-0 after:bottom-0 after:border-b-[3px] after:border-terracotta'
                  : 'text-stone-muted hover:text-forest',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {items.map((item) => {
          const isSelected = item.id === activeId;
          return (
            <div
              key={item.id}
              id={`${baseId}-panel-${item.id}`}
              role="tabpanel"
              aria-labelledby={`${baseId}-tab-${item.id}`}
              hidden={!isSelected}
              tabIndex={isSelected ? 0 : undefined}
            >
              {isSelected && item.panel}
            </div>
          );
        })}
      </div>
    </div>
  );
}
