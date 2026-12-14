export interface PageLoaderProps {
  label?: string;
}

export function PageLoader({ label = 'Loading OriginArc workspace' }: PageLoaderProps) {
  return (
    <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <p className="font-serif text-2xl tracking-wide text-forest">OriginArc</p>
      <progress aria-label={label} className="h-0.5 w-36 accent-terracotta" />
      <p className="font-sans text-xs uppercase tracking-editorial text-stone-muted">
        {label}
      </p>
    </div>
  );
}
