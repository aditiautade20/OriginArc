import { NavLink } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { Badge, OriginArcLogo } from '@/components/common';
import { useAuth } from '@/hooks';
import type { NavGroup } from '@/types';
import { cn } from '@/utils';

export interface DashboardSidebarProps {
  portalLabel: string;
  identityName: string;
  identityMeta: string;
  identityLogoUrl?: string | null;
  navGroups: NavGroup[];
  tone: 'brand' | 'admin';
  onNavigate?: () => void;
}

export function DashboardSidebar({
  portalLabel,
  identityName,
  identityMeta,
  identityLogoUrl,
  navGroups,
  tone,
  onNavigate,
}: DashboardSidebarProps) {
  const { signOut } = useAuth();
  const isAdmin = tone === 'admin';
  const brandInitial = identityName.trim().charAt(0).toUpperCase() || 'B';

  return (
    <div
      className={cn(
        'flex h-full flex-col',
        isAdmin ? 'bg-forest text-alabaster' : 'bg-sand/55 text-forest',
      )}
    >
      <div
        className={cn(
          'border-b px-5 py-5',
          isAdmin ? 'border-forest-light' : 'border-stone-border',
        )}
      >
        <OriginArcLogo
          size="sm"
          tone={isAdmin ? 'light' : 'dark'}
          subtitle={portalLabel}
        />
        <div
          className={cn(
            'mt-4 border p-3',
            isAdmin
              ? 'border-forest-light bg-forest-dark/60'
              : 'border-stone-border bg-surface',
          )}
        >
          <div className="flex items-center gap-2.5">
            {!isAdmin && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden border border-stone-border bg-alabaster">
                {identityLogoUrl ? (
                  <img
                    src={identityLogoUrl}
                    alt={`${identityName} logo`}
                    className="h-full w-full object-contain p-0.5"
                  />
                ) : (
                  <span className="font-serif text-base font-semibold text-forest">
                    {brandInitial}
                  </span>
                )}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate font-serif text-base font-medium">{identityName}</p>
                <Badge tone={isAdmin ? 'terracotta' : 'sand'}>
                  {isAdmin ? 'Owner' : 'Partner'}
                </Badge>
              </div>
              <p
                className={cn(
                  'mt-0.5 truncate font-sans text-[0.7rem]',
                  isAdmin ? 'text-alabaster/70' : 'text-stone-muted',
                )}
              >
                {identityMeta}
              </p>
            </div>
          </div>
        </div>
      </div>

      <nav
        aria-label={`${portalLabel} navigation`}
        className="flex-1 overflow-y-auto overscroll-contain px-3 py-5"
      >
        <div className="space-y-6">
          {navGroups.map((group) => (
            <div key={group.heading}>
              <p
                className={cn(
                  'px-3 font-sans text-[0.65rem] font-semibold uppercase tracking-editorial',
                  isAdmin ? 'text-alabaster/60' : 'text-stone-muted',
                )}
              >
                {group.heading}
              </p>
              <ul className="mt-2 space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                          cn(
                            'flex min-h-[2.5rem] items-center gap-3 border-l-2 px-3 py-2 font-sans text-xs font-medium tracking-wide transition-colors',
                            isAdmin
                              ? isActive
                                ? 'border-terracotta bg-forest-light text-alabaster'
                                : 'border-transparent text-alabaster/75 hover:bg-forest-light/60 hover:text-alabaster'
                              : isActive
                                ? 'border-terracotta bg-surface text-forest'
                                : 'border-transparent text-stone-muted hover:bg-surface/70 hover:text-forest',
                          )
                        }
                      >
                        {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <div
        className={cn(
          'border-t px-3 py-3',
          isAdmin ? 'border-forest-light' : 'border-stone-border',
        )}
      >
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            void signOut();
          }}
          className={cn(
            'flex min-h-[2.5rem] w-full items-center gap-3 px-3 py-2 font-sans text-xs font-medium tracking-wide transition-colors',
            isAdmin
              ? 'text-alabaster/80 hover:bg-forest-light/60 hover:text-alabaster'
              : 'text-stone-muted hover:bg-surface hover:text-forest',
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}
