import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { PageLoader } from '@/components/feedback';
import { ROUTES } from '@/constants';
import { useAuth } from '@/hooks';
import type { UserRole } from '@/types';

export interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  requireApprovedBrand?: boolean;
}

/**
 * Guards private Customer Account, Brand Partner, and Owner Admin routes.
 * Relies strictly on verified Supabase Auth session, database profile role,
 * and approved brand status — never hardcoded permissions or fake auth.
 */
export function ProtectedRoute({
  allowedRoles,
  requireApprovedBrand = false,
}: ProtectedRouteProps) {
  const location = useLocation();
  const {
    user,
    profile,
    brand,
    hasPendingBrandApplication,
    sessionExpired,
    isLoading,
    isConfigured,
  } = useAuth();

  if (isLoading) {
    return <PageLoader label="Verifying portal access" />;
  }

  if (!isConfigured || !user) {
    const isAdminRoute = allowedRoles.length === 1 && allowedRoles[0] === 'admin';
    const baseLogin = isAdminRoute ? ROUTES.admin.login : ROUTES.auth.login;
    const loginPath = sessionExpired ? `${baseLogin}?reason=session-expired` : baseLogin;

    return <Navigate to={loginPath} replace state={{ from: location }} />;
  }

  if (profile?.accountStatus === 'suspended') {
    return <Navigate to={ROUTES.auth.unauthorized} replace />;
  }

  if (hasPendingBrandApplication) {
    return <Navigate to={ROUTES.auth.unauthorized} replace />;
  }

  if (!profile || !allowedRoles.includes(profile.role)) {
    return <Navigate to={ROUTES.auth.unauthorized} replace />;
  }

  if (requireApprovedBrand && brand?.status !== 'approved') {
    return <Navigate to={ROUTES.auth.unauthorized} replace />;
  }

  return <Outlet />;
}
