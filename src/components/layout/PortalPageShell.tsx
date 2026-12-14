import { Badge, SectionHeading } from '@/components/common';
import { EmptyState } from '@/components/feedback';

export interface PortalPageShellProps {
  portal: 'Brand Partner' | 'Owner Admin';
  eyebrow: string;
  title: string;
  description: string;
  plannedTables: string[];
  stepTwoFocus: string[];
}

export function PortalPageShell({
  portal,
  eyebrow,
  title,
  description,
  plannedTables,
  stepTwoFocus,
}: PortalPageShellProps) {
  return (
    <div className="space-y-8">
      <div className="border-b border-stone-border pb-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge tone={portal === 'Owner Admin' ? 'forest' : 'terracotta'}>
            {portal} Portal
          </Badge>
          <Badge tone="sand">Step 1 Architecture Placeholder</Badge>
        </div>
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow={eyebrow}
          title={title}
          description={description}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border border-stone-border bg-surface p-6">
          <h2 className="font-serif text-xl text-forest">Planned Step 2 Capabilities</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-stone-muted">
            {stepTwoFocus.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-terracotta" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="border border-stone-border bg-surface p-6">
          <h2 className="font-serif text-xl text-forest">Associated Supabase Tables</h2>
          <p className="mt-1 text-xs text-stone-muted">
            Schema interfaces are defined in <code>src/types/database.ts</code>; migrations and RLS
            policies will be applied in Step 2.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {plannedTables.map((table) => (
              <code
                key={table}
                className="border border-stone-border bg-sand/60 px-2.5 py-1 font-mono text-xs text-forest"
              >
                {table}
              </code>
            ))}
          </div>
        </section>
      </div>

      <EmptyState
        eyebrow="Module Reserved"
        title={`${title} Workspace Ready`}
        description="Routing, role-gated layout shell, and service boundaries are established. Database queries and interactive mutations will be connected in Step 2."
      />
    </div>
  );
}
