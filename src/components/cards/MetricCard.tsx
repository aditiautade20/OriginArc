import { cn } from '@/utils';

export interface MetricCardProps {
  label: string;
  value: string;
  helper?: string;
  className?: string;
}

export function MetricCard({ label, value, helper, className }: MetricCardProps) {
  return (
    <div className={cn('border border-stone-border bg-surface p-5', className)}>
      <p className="font-sans text-[0.6875rem] font-medium uppercase tracking-editorial text-stone-muted">
        {label}
      </p>
      <p className="mt-2 font-serif text-3xl font-medium text-forest">{value}</p>
      {helper && <p className="mt-1.5 font-sans text-xs text-stone-subtle">{helper}</p>}
    </div>
  );
}
