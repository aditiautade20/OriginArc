import {
  Activity,
  Award,
  BarChart3,
  Boxes,
  CheckSquare,
  ClipboardCheck,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  Package,
  PlusCircle,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import type { NavGroup, NavItem } from '@/types';
import { ROUTES } from './routes';

export const PUBLIC_PRIMARY_NAV: NavItem[] = [
  { label: 'Shop All', to: ROUTES.public.shop },
  { label: 'Brands', to: ROUTES.public.brands },
  { label: 'Material Lab', to: ROUTES.public.materialLab },
  { label: 'Circularity & Impact', to: ROUTES.public.impact },
  { label: 'About Us', to: ROUTES.public.about },
];

export const BRANDS_DROPDOWN_ITEMS: NavItem[] = [
  {
    label: 'BANANA labs',
    to: ROUTES.public.bananaLabs,
    description: 'Indian craft heritage & low-waste design',
  },
  {
    label: 'CALIDA',
    to: ROUTES.public.calida,
    description: 'Swiss heritage & natural fibre longevity',
  },
  {
    label: 'Wellicious',
    to: ROUTES.public.wellicious,
    description: 'Circular organic cotton activewear',
  },
  {
    label: 'View All Brands',
    to: ROUTES.public.brands,
  },
];

export const PUBLIC_FOOTER_GROUPS: NavGroup[] = [
  {
    heading: 'Explore',
    items: [
      { label: 'Shop All', to: ROUTES.public.shop },
      { label: 'Brands', to: ROUTES.public.brands },
      { label: 'Material Lab', to: ROUTES.public.materialLab },
      { label: 'Circularity & Impact', to: ROUTES.public.impact },
      { label: 'About Us', to: ROUTES.public.about },
    ],
  },
  {
    heading: 'Partners & Policies',
    items: [
      { label: 'Become a Brand Partner', to: ROUTES.public.partnerWithUs },
      { label: 'Track Brand Application', to: ROUTES.public.brandApplicationStatus },
      { label: 'Return and Take-Back Policy', to: ROUTES.public.returnPolicy },
      { label: 'Privacy Policy', to: ROUTES.public.privacyPolicy },
      { label: 'Terms and Conditions', to: ROUTES.public.terms },
    ],
  },
];

export const BRAND_NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Brand Partner Studio',
    items: [
      { label: 'Overview', to: ROUTES.brand.dashboard, icon: LayoutDashboard },
      { label: 'My Products', to: ROUTES.brand.products, icon: Package },
      { label: 'Add New Product', to: ROUTES.brand.newProduct, icon: PlusCircle },
      { label: 'Inventory', to: ROUTES.brand.inventory, icon: Boxes },
      { label: 'Orders', to: ROUTES.brand.orders, icon: ShoppingBag },
      { label: 'Brand Profile', to: ROUTES.brand.profile, icon: Store },
      { label: 'Settings', to: ROUTES.brand.settings, icon: Settings },
    ],
  },
];

export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Overview & Brands',
    items: [
      { label: 'Overview', to: ROUTES.admin.dashboard, icon: LayoutDashboard },
      { label: 'Brand Applications', to: ROUTES.admin.applications, icon: ClipboardCheck },
      { label: 'Brand Management', to: ROUTES.admin.brands, icon: Store },
    ],
  },
  {
    heading: 'Catalog & Customers',
    items: [
      { label: 'Product Approvals', to: ROUTES.admin.productApprovals, icon: CheckSquare },
      { label: 'All Products', to: ROUTES.admin.products, icon: Package },
      { label: 'Customer Management', to: ROUTES.admin.customers, icon: Users },
    ],
  },
  {
    heading: 'Commerce & Finance',
    items: [
      { label: 'Orders', to: ROUTES.admin.orders, icon: ShoppingBag },
      { label: 'Payments & Payouts', to: ROUTES.admin.payments, icon: CreditCard },
    ],
  },
  {
    heading: 'Storefront & Governance',
    items: [
      { label: 'Categories', to: ROUTES.admin.categories, icon: FolderTree },
      { label: 'Homepage Management', to: ROUTES.admin.homepage, icon: Sparkles },
      { label: 'Impact & Sustainability', to: ROUTES.admin.impact, icon: Award },
      { label: 'Reports & Analytics', to: ROUTES.admin.reports, icon: BarChart3 },
      { label: 'Settings', to: ROUTES.admin.settings, icon: Activity },
      { label: 'Audit Logs', to: ROUTES.admin.auditLogs, icon: ShieldAlert },
    ],
  },
];
