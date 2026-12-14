import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/utils';

type AlertTone = 'info' | 'warning' | 'error' | 'success';

const toneStyles: Record<AlertTone, { container: string; icon: typeof Info }> = {
  info: {
    container: 'border-stone-border bg-sand/60 text-forest',
    icon: Info,
  },
  warning: {
    container: 'border-status-warning/35 bg-status-warning/5 text-forest',
    icon: AlertCircle,
  },
  error: {
    container: 'border-status-danger/40 bg-status-danger/5 text-status-danger',
    icon: AlertCircle,
  },
  success: {
    container: 'border-status-success/40 bg-status-success/5 text-forest',
    icon: CheckCircle2,
  },
};

export interface AlertBannerProps {
  tone?: AlertTone;
  title: string;
  description?: ReactNode;
  className?: string;
}

export function AlertBanner({
  tone = 'info',
  title,
  description,
  className,
}: AlertBannerProps) {
  const { container, icon: Icon } = toneStyles[tone];

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 border px-4 py-3.5', container, className)}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 text-sm">
        <p className="font-medium">{title}</p>
        {description && <div className="mt-1 text-xs leading-relaxed text-stone-muted">{description}</div>}
      </div>
    </div>
  );
}
