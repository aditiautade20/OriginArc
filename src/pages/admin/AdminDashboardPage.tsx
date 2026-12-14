import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  BrandApplicationStatusBadge,
  ButtonLink,
  ProductStatusBadge,
  SectionHeading,
} from '@/components/common';
import { MetricCard } from '@/components/cards';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { ROUTES } from '@/constants';
import { useDocumentTitle } from '@/hooks';
import {
  adminService,
  brandApplicationService,
  isSupabaseConfigured,
  productService,
} from '@/services';
import type {
  AdminBrandOverviewRecord,
  AdminCustomerRecord,
  AdminOrderRecord,
  BrandApplicationRecord,
  BrandProductRecord,
} from '@/types';
import { formatCurrencyInr, mapAuthErrorToFriendlyMessage } from '@/utils';

export function AdminDashboardPage() {
  useDocumentTitle('Owner Overview');
  const configured = isSupabaseConfigured();

  const [brands, setBrands] = useState<AdminBrandOverviewRecord[]>([]);
  const [applications, setApplications] = useState<BrandApplicationRecord[]>([]);
  const [products, setProducts] = useState<BrandProductRecord[]>([]);
  const [customers, setCustomers] = useState<AdminCustomerRecord[]>([]);
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    void Promise.all([
      adminService.listAllBrandsForAdmin().catch(() => []),
      brandApplicationService.listAllApplicationsForAdmin({ status: 'All' }).catch(() => []),
      productService.listProductsForAdmin({ status: 'All' }).catch(() => []),
      adminService.listCustomersForAdmin().catch(() => []),
      adminService.listAllOrdersForAdmin().catch(() => []),
    ])
      .then(([b, a, p, c, o]) => {
        setBrands(b);
        setApplications(a);
        setProducts(p);
        setCustomers(c);
        setOrders(o);
      })
      .catch((err) => setError(mapAuthErrorToFriendlyMessage(err)))
      .finally(() => setIsLoading(false));
  }, [configured]);

  const metrics = useMemo(() => {
    const approvedBrands = brands.filter((b) => b.status === 'approved').length;
    const pendingApps = applications.filter((a) =>
      ['Pending', 'Under Review', 'More Information Required'].includes(a.status),
    ).length;
    const pendingProducts = products.filter(
      (p) => p.status === 'Pending Approval' || p.revisionStatus === 'Pending Approval',
    ).length;
    const publishedProducts = products.filter((p) => p.status === 'Published').length;
    const paidSales = orders
      .filter((o) => o.paymentStatus === 'Paid' && o.status !== 'Refunded')
      .reduce((sum, o) => sum + o.totalInr, 0);

    return {
      totalBrands: brands.length,
      pendingApps,
      approvedBrands,
      totalProducts: products.length,
      pendingProducts,
      publishedProducts,
      totalCustomers: customers.length,
      totalOrders: orders.length,
      totalSalesInr: paidSales,
    };
  }, [applications, brands, customers.length, orders, products]);

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      counts.set(p.productCategory, (counts.get(p.productCategory) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [products]);

  const monthlyOrderTrend = useMemo(() => {
    const map = new Map<string, { month: string; orders: number; salesInr: number }>();
    for (const o of orders) {
      const dt = new Date(o.placedAt);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      const entry = map.get(key) ?? { month: label, orders: 0, salesInr: 0 };
      entry.orders += 1;
      if (o.paymentStatus === 'Paid') {
        entry.salesInr += o.totalInr;
      }
      map.set(key, entry);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-6)
      .map(([, val]) => val);
  }, [orders]);

  const val = (num: number) => (!configured ? '—' : isLoading ? '…' : String(num));

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-stone-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Platform Governance"
          title="Owner Dashboard Overview"
          description="Live operational metrics sourced strictly from Supabase records across brands, catalogs, customers, and verified multi-brand orders."
        />
        <div className="flex flex-wrap gap-2">
          <ButtonLink to={ROUTES.admin.applications} variant="primary" size="sm">
            Brand Applications
          </ButtonLink>
          <ButtonLink to={ROUTES.admin.productApprovals} variant="secondary" size="sm">
            Product Approvals
          </ButtonLink>
        </div>
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase credentials not configured"
          description="Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local and run migrations 0001 through 0005 to view live marketplace data."
        />
      )}

      {error && <AlertBanner tone="warning" title="Overview Notice" description={error} />}

      {/* 9 Required Summary KPI Cards */}
      <section aria-label="Marketplace KPIs">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard
            label="Total Brands"
            value={val(metrics.totalBrands)}
            helper="All provisioned brand records"
          />
          <MetricCard
            label="Pending Brand Applications"
            value={val(metrics.pendingApps)}
            helper="Awaiting owner decision"
          />
          <MetricCard
            label="Approved Brands"
            value={val(metrics.approvedBrands)}
            helper="Active studio accounts"
          />
          <MetricCard
            label="Total Products"
            value={val(metrics.totalProducts)}
            helper="Submitted across all brands"
          />
          <MetricCard
            label="Pending Product Approvals"
            value={val(metrics.pendingProducts)}
            helper="In catalog review queue"
          />
          <MetricCard
            label="Published Products"
            value={val(metrics.publishedProducts)}
            helper="Visible on OriginArc Shop"
          />
          <MetricCard
            label="Total Customers"
            value={val(metrics.totalCustomers)}
            helper="Registered customer profiles"
          />
          <MetricCard
            label="Total Orders"
            value={val(metrics.totalOrders)}
            helper="Customer marketplace orders"
          />
          <MetricCard
            label="Total Sales"
            value={
              !configured
                ? '—'
                : isLoading
                  ? '…'
                  : formatCurrencyInr(metrics.totalSalesInr)
            }
            helper="Verified paid INR order volume"
          />
        </div>
      </section>

      {/* Real-Data Charts: Monthly Order Trends & Category Breakdown */}
      <section className="grid gap-6 lg:grid-cols-2">
        <article className="border border-stone-border bg-surface p-6">
          <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
            Sales &amp; Order Trends
          </p>
          <h2 className="mt-1 font-serif text-2xl text-forest">Monthly Order Activity</h2>

          {monthlyOrderTrend.length === 0 ? (
            <EmptyState
              className="mt-4"
              title="No completed order records yet"
              description="Monthly sales and order charts render automatically once customers place verified orders."
            />
          ) : (
            <div className="mt-6 space-y-3">
              {(() => {
                const maxOrders = Math.max(...monthlyOrderTrend.map((m) => m.orders), 1);
                return monthlyOrderTrend.map((m) => (
                  <div key={m.month} className="space-y-1">
                    <div className="flex justify-between font-sans text-xs">
                      <span className="font-medium text-forest">{m.month}</span>
                      <span className="tabular-nums text-stone-muted">
                        {m.orders} orders · {formatCurrencyInr(m.salesInr)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-sand/70">
                      <div
                        className="h-full bg-forest"
                        style={{ width: `${Math.round((m.orders / maxOrders) * 100)}%` }}
                      />
                    </div>
                  </div>
                ));
              })()}
            </div>
          )}
        </article>

        <article className="border border-stone-border bg-surface p-6">
          <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
            Catalog &amp; Brand Distribution
          </p>
          <h2 className="mt-1 font-serif text-2xl text-forest">Products by Category</h2>

          {categoryBreakdown.length === 0 ? (
            <EmptyState
              className="mt-4"
              title="No submitted catalog products yet"
              description="Category performance distribution populates as approved brands submit garments."
            />
          ) : (
            <div className="mt-6 space-y-3">
              {(() => {
                const maxCat = Math.max(...categoryBreakdown.map(([, c]) => c), 1);
                return categoryBreakdown.map(([cat, count]) => (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between font-sans text-xs">
                      <span className="font-medium text-forest">{cat}</span>
                      <span className="tabular-nums text-stone-muted">{count} product(s)</span>
                    </div>
                    <div className="h-2.5 w-full bg-sand/70">
                      <div
                        className="h-full bg-terracotta"
                        style={{ width: `${Math.round((count / maxCat) * 100)}%` }}
                      />
                    </div>
                  </div>
                ));
              })()}
            </div>
          )}
        </article>
      </section>

      {/* Recent Applications, Recent Product Submissions & Recent Orders */}
      <section className="grid gap-6 lg:grid-cols-3">
        {/* Recent Brand Applications */}
        <article className="border border-stone-border bg-surface p-5">
          <div className="flex items-center justify-between border-b border-stone-border pb-3">
            <h2 className="font-serif text-xl text-forest">Recent Applications</h2>
            <Link
              to={ROUTES.admin.applications}
              className="inline-flex items-center gap-1 font-sans text-xs text-terracotta hover:underline"
            >
              View all <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
          {applications.length === 0 ? (
            <p className="pt-4 font-sans text-xs text-stone-muted">
              No brand applications recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-stone-border/70">
              {applications.slice(0, 5).map((app) => (
                <li key={app.id} className="flex items-center justify-between gap-2 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-forest">{app.brandName}</p>
                    <p className="truncate text-stone-subtle">{app.businessEmail}</p>
                  </div>
                  <BrandApplicationStatusBadge status={app.status} />
                </li>
              ))}
            </ul>
          )}
        </article>

        {/* Recent Product Submissions */}
        <article className="border border-stone-border bg-surface p-5">
          <div className="flex items-center justify-between border-b border-stone-border pb-3">
            <h2 className="font-serif text-xl text-forest">Recent Product Submissions</h2>
            <Link
              to={ROUTES.admin.productApprovals}
              className="inline-flex items-center gap-1 font-sans text-xs text-terracotta hover:underline"
            >
              Review <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
          {products.length === 0 ? (
            <p className="pt-4 font-sans text-xs text-stone-muted">
              No product submissions recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-stone-border/70">
              {products.slice(0, 5).map((prod) => (
                <li key={prod.id} className="flex items-center justify-between gap-2 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-forest">{prod.name}</p>
                    <p className="truncate text-stone-subtle">
                      {prod.brandName ?? 'Partner'} · {formatCurrencyInr(prod.sellingPriceInr)}
                    </p>
                  </div>
                  <ProductStatusBadge status={prod.status} />
                </li>
              ))}
            </ul>
          )}
        </article>

        {/* Recent Orders */}
        <article className="border border-stone-border bg-surface p-5">
          <div className="flex items-center justify-between border-b border-stone-border pb-3">
            <h2 className="font-serif text-xl text-forest">Recent Orders</h2>
            <Link
              to={ROUTES.admin.orders}
              className="inline-flex items-center gap-1 font-sans text-xs text-terracotta hover:underline"
            >
              View all <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="pt-4 font-sans text-xs text-stone-muted">
              No marketplace orders recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-stone-border/70">
              {orders.slice(0, 5).map((ord) => (
                <li key={ord.id} className="flex items-center justify-between gap-2 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-mono font-medium text-forest">
                      {ord.orderNumber}
                    </p>
                    <p className="truncate text-stone-subtle">{ord.customerEmail}</p>
                  </div>
                  <span className="font-medium tabular-nums text-forest">
                    {formatCurrencyInr(ord.totalInr)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </div>
  );
}
