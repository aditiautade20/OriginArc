import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useDialog } from '@/hooks';
import { cn } from '@/utils';

export interface MobileDrawerProps {
  id: string;
  isOpen: boolean;
  onClose: () => void;
  title: string;
  tone?: 'light' | 'dark';
  children: ReactNode;
}

/**
 * Accessible slide-over drawer backed by a native modal <dialog>.
 * Keeps background content inert and handles Escape + backdrop dismissal natively.
 */
export function MobileDrawer({
  id,
  isOpen,
  onClose,
  title,
  tone = 'light',
  children,
}: MobileDrawerProps) {
  const { dialogRef, handleCancel, handleBackdropClick } = useDialog(isOpen, onClose);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen) return;
    dialog.scrollTop = 0;
  }, [dialogRef, isOpen]);

  const isDark = tone === 'dark';

  return (
    <dialog
      ref={dialogRef}
      id={id}
      aria-label={title}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      className={cn(
        'oa-dialog fixed inset-0 m-0 h-dvh max-h-none w-[min(21rem,86dvw)] max-w-none border-r p-0',
        isDark
          ? 'border-forest-light bg-forest text-alabaster'
          : 'border-stone-border bg-alabaster text-forest',
      )}
    >
      <div className="flex h-full flex-col">
        <div
          className={cn(
            'flex items-center justify-between border-b px-5 py-4',
            isDark ? 'border-forest-light' : 'border-stone-border',
          )}
        >
          <span className="font-serif text-lg font-medium tracking-wide">{title}</span>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label={`Close ${title}`}
            className={cn(
              'inline-flex min-h-[2.5rem] min-w-[2.5rem] items-center justify-center transition-colors',
              isDark ? 'text-alabaster hover:bg-forest-light' : 'text-forest hover:bg-sand/60',
            )}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-6">{children}</div>
      </div>
    </dialog>
  );
}
