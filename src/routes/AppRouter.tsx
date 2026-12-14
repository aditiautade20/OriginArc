import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES } from '@/constants';
import {
  AdminDashboardLayout,
  BrandDashboardLayout,
  PublicLayout,
} from '@/layouts';
import {
  AdminAllProductsPage,
  AdminAuditLogsPage,
  AdminBrandApplicationsPage,
  AdminBrandsPage,
  AdminCategoriesPage,
  AdminCustomersPage,
  AdminDashboardPage,
  AdminHomepagePage,
  AdminImpactPage,
  AdminLoginPage,
  AdminOrdersPage,
  AdminPaymentsPage,
  AdminProductsPage,
  AdminReportsPage,
  AdminSettingsPage,
} from '@/pages/admin';
import {
  ForgotPasswordPage,
  LoginPage,
  ResetPasswordPage,
  SignUpPage,
  UnauthorizedPage,
} from '@/pages/auth';
import {
  BrandApplicationPage,
  BrandApplicationStatusPage,
  BrandChangeRequestsPage,
  BrandCircularityPage,
  BrandDashboardPage,
  BrandInventoryPage,
  BrandOrdersPage,
  BrandProductFormPage,
  BrandProductsPage,
  BrandProfilePage,
  BrandSettingsPage,
} from '@/pages/brand';
import { CustomerAccountPage } from '@/pages/customer';
import {
  AboutPage,
  BrandDetailPage,
  BrandsPage,
  HomePage,
  ImpactPage,
  MaterialLabPage,
  NotFoundPage,
  PartnerWithUsPage,
  PrivacyPolicyPage,
  ProductDetailPage,
  ReturnTakeBackPolicyPage,
  ShopPage,
  TermsConditionsPage,
} from '@/pages/public';
import { ProtectedRoute } from './ProtectedRoute';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 1. Public Storefront, Partner Onboarding, Auth & Customer Account Routes */}
        <Route element={<PublicLayout />}>
          <Route path={ROUTES.public.home} element={<HomePage />} />
          <Route path={ROUTES.public.shop} element={<ShopPage />} />
          <Route path={ROUTES.public.brands} element={<BrandsPage />} />
          <Route path={ROUTES.public.brandDetail} element={<BrandDetailPage />} />
          <Route path={ROUTES.public.materialLab} element={<MaterialLabPage />} />
          <Route path={ROUTES.public.impact} element={<ImpactPage />} />
          <Route path={ROUTES.public.about} element={<AboutPage />} />
          <Route path={ROUTES.public.productDetail} element={<ProductDetailPage />} />

          {/* Brand Partner Onboarding Public Routes */}
          <Route path={ROUTES.public.partnerWithUs} element={<PartnerWithUsPage />} />
          <Route
            path={ROUTES.public.legacyBecomeAPartner}
            element={<Navigate to={ROUTES.public.partnerWithUs} replace />}
          />
          <Route path={ROUTES.public.brandApply} element={<BrandApplicationPage />} />
          <Route
            path={ROUTES.public.brandApplicationStatus}
            element={<BrandApplicationStatusPage />}
          />

          <Route path={ROUTES.public.returnPolicy} element={<ReturnTakeBackPolicyPage />} />
          <Route path={ROUTES.public.privacyPolicy} element={<PrivacyPolicyPage />} />
          <Route path={ROUTES.public.terms} element={<TermsConditionsPage />} />

          {/* Customer Authentication Routes */}
          <Route path={ROUTES.auth.login} element={<LoginPage />} />
          <Route path={ROUTES.admin.login} element={<AdminLoginPage />} />
          <Route path={ROUTES.auth.signup} element={<SignUpPage />} />
          <Route path={ROUTES.auth.register} element={<Navigate to={ROUTES.auth.signup} replace />} />
          <Route path={ROUTES.auth.forgotPassword} element={<ForgotPasswordPage />} />
          <Route path={ROUTES.auth.resetPassword} element={<ResetPasswordPage />} />
          <Route path={ROUTES.auth.unauthorized} element={<UnauthorizedPage />} />

          {/* Protected Customer Account Dashboard (/account) */}
          <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
            <Route path={ROUTES.customer.account} element={<CustomerAccountPage />} />
          </Route>

          {/* Catch-all within PublicLayout */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* 2. Brand Partner Portal (Approved Brands Only) */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['brand']} requireApprovedBrand />
          }
        >
          <Route path={ROUTES.brand.root} element={<BrandDashboardLayout />}>
            <Route index element={<Navigate to={ROUTES.brand.dashboard} replace />} />
            <Route path="dashboard" element={<BrandDashboardPage />} />
            <Route path="products" element={<BrandProductsPage />} />
            <Route path="products/new" element={<BrandProductFormPage />} />
            <Route path="products/:id/edit" element={<BrandProductFormPage />} />
            <Route path="inventory" element={<BrandInventoryPage />} />
            <Route path="orders" element={<BrandOrdersPage />} />
            <Route path="profile" element={<BrandProfilePage />} />
            <Route path="circularity" element={<BrandCircularityPage />} />
            <Route path="change-requests" element={<BrandChangeRequestsPage />} />
            <Route path="settings" element={<BrandSettingsPage />} />
          </Route>
        </Route>

        {/* 3. Owner / Admin Governance Portal */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path={ROUTES.admin.root} element={<AdminDashboardLayout />}>
            <Route index element={<Navigate to={ROUTES.admin.dashboard} replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="brand-applications" element={<AdminBrandApplicationsPage />} />
            <Route
              path="applications"
              element={<Navigate to={ROUTES.admin.applications} replace />}
            />
            <Route path="brands" element={<AdminBrandsPage />} />
            <Route path="product-approvals" element={<AdminProductsPage />} />
            <Route path="products" element={<AdminAllProductsPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="homepage" element={<AdminHomepagePage />} />
            <Route path="content" element={<Navigate to={ROUTES.admin.homepage} replace />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="impact" element={<AdminImpactPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="analytics" element={<Navigate to={ROUTES.admin.reports} replace />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
