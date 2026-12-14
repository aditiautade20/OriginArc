import { useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useDialog } from '@/hooks';
import { cn } from '@/utils';

export interface ModalDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}

export function ModalDialog({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  className,
}: ModalDialogProps) {
  const titleId = useId();
  const { dialogRef, handleCancel, handleBackdropClick } = useDialog(isOpen, onClose);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      className={cn(
        'oa-dialog m-auto w-[min(92dvw,36rem)] max-h-[88dvh] border border-stone-border bg-alabaster p-0 text-forest shadow-xl',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-stone-border bg-surface px-6 py-5">
        <div>
          <h2 id={titleId} className="font-serif text-2xl font-medium text-forest">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 font-sans text-xs text-stone-muted">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="inline-flex min-h-[2.5rem] min-w-[2.5rem] items-center justify-center border border-transparent text-forest transition-colors hover:border-stone-border hover:bg-sand/50"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="overflow-y-auto px-6 py-6">{children}</div>
    </dialog>
  );
}
