import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import {
  DashboardSidebar,
  DashboardTopBar,
  MobileDrawer,
} from '@/components/navigation';
import { BRAND_NAV_GROUPS } from '@/constants';
import { useAuth } from '@/hooks';
import { brandProfileService } from '@/services';

/**
 * Layout 2: Brand Partner Workspace Layout.
 * Restricted to approved brands via ProtectedRoute.
 */
export function BrandDashboardLayout() {
  const { brand, profile } = useAuth();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [resolvedLogoUrl, setResolvedLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void brandProfileService
      .resolveBrandLogoDisplayUrl(brand?.logoUrl)
      .then((url) => {
        if (mounted) setResolvedLogoUrl(url);
      })
      .catch(() => {
        if (mounted) setResolvedLogoUrl(null);
      });
    return () => {
      mounted = false;
    };
  }, [brand?.logoUrl]);

  const brandName = brand?.name ?? 'Brand Partner Studio';
  const brandMeta = brand ? `Status: ${brand.status}` : profile?.email ?? 'Authenticated Partner';

  const sidebarContent = (
    <DashboardSidebar
      portalLabel="Partner Studio"
      identityName={brandName}
      identityMeta={brandMeta}
      identityLogoUrl={resolvedLogoUrl}
      navGroups={BRAND_NAV_GROUPS}
      tone="brand"
      onNavigate={() => setIsDrawerOpen(false)}
    />
  );

  return (
    <div className="flex min-h-dvh bg-alabaster text-forest">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <aside className="hidden w-[17rem] shrink-0 border-r border-stone-border lg:block">
        <div className="sticky top-0 h-dvh">{sidebarContent}</div>
      </aside>

      <MobileDrawer
        id="brand-sidebar-drawer"
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title="Brand Partner Menu"
        tone="light"
      >
        {sidebarContent}
      </MobileDrawer>

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardTopBar
          portalTitle={brandName}
          accountLabel={profile?.email ?? 'Brand Partner'}
          drawerId="brand-sidebar-drawer"
          isDrawerOpen={isDrawerOpen}
          onOpenDrawer={() => setIsDrawerOpen(true)}
          tone="brand"
        />
        <main className="flex-1 p-5 sm:p-8 lg:p-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
