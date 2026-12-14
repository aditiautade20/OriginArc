import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import {
  DashboardSidebar,
  DashboardTopBar,
  MobileDrawer,
} from '@/components/navigation';
import { ADMIN_NAV_GROUPS } from '@/constants';
import { useAuth } from '@/hooks';

/**
 * Layout 3: Platform Owner / Admin Governance Layout.
 * Restricted to platform owners/admins via ProtectedRoute.
 */
export function AdminDashboardLayout() {
  const { profile } = useAuth();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const accountName = profile?.fullName ?? 'Marketplace Owner';
  const accountMeta = profile?.email ?? 'Platform Administrator';

  const sidebarContent = (
    <DashboardSidebar
      portalLabel="Owner Governance"
      identityName={accountName}
      identityMeta={accountMeta}
      navGroups={ADMIN_NAV_GROUPS}
      tone="admin"
      onNavigate={() => setIsDrawerOpen(false)}
    />
  );

  return (
    <div className="flex min-h-dvh bg-alabaster text-forest">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <aside className="hidden w-[17rem] shrink-0 border-r border-forest-light lg:block">
        <div className="sticky top-0 h-dvh">{sidebarContent}</div>
      </aside>

      <MobileDrawer
        id="admin-sidebar-drawer"
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title="Owner Governance Menu"
        tone="dark"
      >
        {sidebarContent}
      </MobileDrawer>

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardTopBar
          portalTitle="OriginArc Governance"
          accountLabel={accountMeta}
          drawerId="admin-sidebar-drawer"
          isDrawerOpen={isDrawerOpen}
          onOpenDrawer={() => setIsDrawerOpen(true)}
          tone="admin"
        />
        <main className="flex-1 p-5 sm:p-8 lg:p-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
