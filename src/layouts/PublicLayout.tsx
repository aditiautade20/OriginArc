import { Outlet } from 'react-router-dom';
import { CartDrawer } from '@/components/modals';
import { PublicFooter, PublicHeader } from '@/components/navigation';

/**
 * Layout 1: Public Customer & Editorial Website Layout.
 */
export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-alabaster text-forest">
      <PublicHeader />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
      <CartDrawer />
    </div>
  );
}
