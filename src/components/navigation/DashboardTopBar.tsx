import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ExternalLink, LogOut, Menu } from 'lucide-react';
import { ModalDialog } from '@/components/modals';
import { ROUTES } from '@/constants';
import { useAuth } from '@/hooks';
import { cn } from '@/utils';

export interface DashboardTopBarProps {
  portalTitle: string;
  accountLabel: string;
  drawerId: string;
  isDrawerOpen: boolean;
  onOpenDrawer: () => void;
  tone: 'brand' | 'admin';
}

export function DashboardTopBar({
  portalTitle,
  accountLabel,
  drawerId,
  isDrawerOpen,
  onOpenDrawer,
  tone,
}: DashboardTopBarProps) {
  const { signOut } = useAuth();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-stone-border bg-surface px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open workspace navigation"
            aria-expanded={isDrawerOpen}
            aria-controls={drawerId}
            className="inline-flex min-h-[2.5rem] min-w-[2.5rem] items-center justify-center border border-stone-border text-forest hover:bg-sand/50 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <p className="truncate font-sans text-[0.65rem] font-semibold uppercase tracking-editorial text-terracotta">
              {tone === 'admin' ? 'Owner Governance Console' : 'Approved Brand Studio'}
            </p>
            <p className="truncate font-serif text-lg font-medium text-forest">{portalTitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setIsNotificationsOpen(true)}
            aria-label="Open notifications"
            className="inline-flex min-h-[2.5rem] min-w-[2.5rem] items-center justify-center border border-stone-border text-forest transition-colors hover:bg-sand/50"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
          </button>

          <Link
            to={ROUTES.public.home}
            className="hidden min-h-[2.5rem] items-center gap-1.5 border border-stone-border px-3 font-sans text-xs font-medium text-forest transition-colors hover:bg-sand/50 sm:inline-flex"
          >
            <span>Storefront</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          <span className="hidden border-l border-stone-border pl-3 font-sans text-xs text-stone-muted md:inline">
            {accountLabel}
          </span>

          <button
            type="button"
            onClick={() => void signOut()}
            className={cn(
              'inline-flex min-h-[2.5rem] items-center gap-1.5 border px-3 font-sans text-xs font-medium transition-colors',
              tone === 'admin'
                ? 'border-forest bg-forest text-alabaster hover:bg-forest-light'
                : 'border-forest/30 text-forest hover:bg-sand/60',
            )}
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      <ModalDialog
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        title="Notifications"
        subtitle="Role-scoped alerts backed by the `notifications` table in Step 2"
      >
        <p className="text-sm leading-relaxed text-stone-muted">
          No active alerts. Product review updates, brand application decisions, and vendor order
          notifications will appear here once Step 2 database policies are enabled.
        </p>
      </ModalDialog>
    </>
  );
}
