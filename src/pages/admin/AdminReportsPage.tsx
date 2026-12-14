import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Button, SectionHeading } from '@/components/common';
import { MetricCard } from '@/components/cards';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { useDocumentTitle } from '@/hooks';
import { adminService, isSupabaseConfigured, productService } from '@/services';
import type {
  AdminCustomerRecord,
  AdminOrderRecord,
  BrandProductRecord,
} from '@/types';
import { formatCurrencyInr, mapAuthErrorToFriendlyMessage } from '@/utils';

export function AdminReportsPage() {
  useDocumentTitle('Reports & Analytics');
  const configured = isSupabaseConfigured();

  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [products, setProducts] = useState<BrandProductRecord[]>([]);
  const [customers, setCustomers] = useState<AdminCustomerRecord[]>([]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [isLoading, setIsLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    void Promise.all([
      adminService.listAllOrdersForAdmin().catch(() => []),
      productService.listProductsForAdmin({ status: 'All' }).catch(() => []),
      adminService.listCustomersForAdmin().catch(() => []),
    ])
      .then(([ords, prods, custs]) => {
        setOrders(ords);
        setProducts(prods);
        setCustomers(custs);
      })
      .catch((err) => setError(mapAuthErrorToFriendlyMessage(err)))
      .finally(() => setIsLoading(false));
  }, [configured]);

  const filteredOrders = useMemo(() => {
    const startMs = fromDate ? Date.parse(`${fromDate}T00:00:00`) : null;
    const endMs = toDate ? Date.parse(`${toDate}T23:59:59`) : null;

    return orders.filter((o) => {
      const ts = Date.parse(o.placedAt);
      if (startMs && ts < startMs) return false;
      if (endMs && ts > endMs) return false;
      return true;
    });
  }, [fromDate, orders, toDate]);

  const filteredCustomers = useMemo(() => {
    const startMs = fromDate ? Date.parse(`${fromDate}T00:00:00`) : null;
    const endMs = toDate ? Date.parse(`${toDate}T23:59:59`) : null;

    return customers.filter((c) => {
      const ts = Date.parse(c.createdAt);
      if (startMs && ts < startMs) return false;
      if (endMs && ts > endMs) return false;
      return true;
    });
  }, [customers, fromDate, toDate]);

  const financials = useMemo(() => {
    const grossSales = filteredOrders
      .filter((o) => o.paymentStatus === 'Paid')
      .reduce((sum, o) => sum + o.totalInr, 0);
    const refunds = filteredOrders
      .filter((o) => o.status === 'Refunded' || o.paymentStatus === 'Refunded')
      .reduce((sum, o) => sum + o.totalInr, 0);
    const splits = filteredOrders.flatMap((o) => o.vendorOrders);
    const commission = splits.reduce((sum, vo) => sum + vo.platformCommissionInr, 0);
    const payouts = splits.reduce((sum, vo) => sum + vo.brandPayoutDueInr, 0);

    const byBrand = new Map<string, { name: string; orders: number; revenue: number }>();
    for (const vo of splits) {
      const entry = byBrand.get(vo.brandId) ?? {
        name: vo.brandName,
        orders: 0,
        revenue: 0,
      };
      entry.orders += 1;
      entry.revenue += vo.subtotalInr;
      byBrand.set(vo.brandId, entry);
    }

    const byCategory = new Map<string, { count: number; published: number }>();
    for (const p of products) {
      const entry = byCategory.get(p.productCategory) ?? { count: 0, published: 0 };
      entry.count += 1;
      if (p.status === 'Published') entry.published += 1;
      byCategory.set(p.productCategory, entry);
    }

    return {
      grossSales,
      refunds,
      commission,
      payouts,
      brandPerformance: Array.from(byBrand.values()).sort((a, b) => b.revenue - a.revenue),
      categoryPerformance: Array.from(byCategory.entries()).sort(
        (a, b) => b[1].count - a[1].count,
      ),
    };
  }, [filteredOrders, products]);

  function exportCsvReport() {
    const headers = [
      'OrderNumber',
      'PlacedAt',
      'CustomerEmail',
      'OrderStatus',
      'PaymentStatus',
      'GrossTotalINR',
      'VendorSplits',
      'PlatformCommissionINR',
      'BrandPayoutDueINR',
    ];
    const rows = filteredOrders.map((o) => {
      const commission = o.vendorOrders.reduce(
        (sum, vo) => sum + vo.platformCommissionInr,
        0,
      );
      const payout = o.vendorOrders.reduce((sum, vo) => sum + vo.brandPayoutDueInr, 0);
      return [
        o.orderNumber,
        o.placedAt,
        o.customerEmail,
        o.status,
        o.paymentStatus,
        String(o.totalInr),
        String(o.vendorOrders.length),
        String(commission),
        String(payout),
      ];
    });

    const csvContent = [headers, ...rows]
      .map((line) => line.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `originarc-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-stone-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Platform Intelligence"
          title="Reports &amp; Analytics"
          description="Actual database reports distinguishing gross INR sales, refunds, platform commissions, and net brand payouts."
        />
        <Button
          type="button"
          variant="primary"
          disabled={!configured || filteredOrders.length === 0}
          onClick={exportCsvReport}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Export Orders CSV
        </Button>
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to inspect live marketplace reports."
        />
      )}

      {error && <AlertBanner tone="warning" title="Report Notice" description={error} />}

      {/* Date Range Filters */}
      <div className="flex flex-wrap items-end gap-4 border border-stone-border bg-surface p-5 text-xs">
        <div>
          <label htmlFor="rep-from" className="block font-semibold uppercase text-stone-muted">
            From Date
          </label>
          <input
            id="rep-from"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="mt-1 min-h-[2.4rem] border border-stone-border bg-alabaster px-3 text-forest"
          />
        </div>
        <div>
          <label htmlFor="rep-to" className="block font-semibold uppercase text-stone-muted">
            To Date
          </label>
          <input
            id="rep-to"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="mt-1 min-h-[2.4rem] border border-stone-border bg-alabaster px-3 text-forest"
          />
        </div>
        {(fromDate || toDate) && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setFromDate('');
              setToDate('');
            }}
          >
            Reset Range
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MetricCard
          label="Gross Paid Sales"
          value={!configured ? '—' : isLoading ? '…' : formatCurrencyInr(financials.grossSales)}
          helper={`${filteredOrders.length} filtered order(s)`}
        />
        <MetricCard
          label="Returns & Refunds"
          value={!configured ? '—' : isLoading ? '…' : formatCurrencyInr(financials.refunds)}
          helper="Refunded orders total"
        />
        <MetricCard
          label="Platform Commission"
          value={!configured ? '—' : isLoading ? '…' : formatCurrencyInr(financials.commission)}
          helper="Retained marketplace fee"
        />
        <MetricCard
          label="Brand Payouts Due"
          value={!configured ? '—' : isLoading ? '…' : formatCurrencyInr(financials.payouts)}
          helper="Net vendor obligation"
        />
        <MetricCard
          label="Customer Registrations"
          value={!configured ? '—' : isLoading ? '…' : String(filteredCustomers.length)}
          helper="Within selected range"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border border-stone-border bg-surface p-6">
          <h2 className="font-serif text-2xl text-forest">Brand Performance</h2>
          {financials.brandPerformance.length === 0 ? (
            <EmptyState
              className="mt-4"
              title="No brand sales recorded in range"
              description="Brand order split revenues populate once verified orders are processed."
            />
          ) : (
            <table className="mt-4 w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-stone-border text-stone-muted">
                  <th className="py-2">Brand</th>
                  <th className="py-2">Vendor Splits</th>
                  <th className="py-2 text-right">Gross Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/60">
                {financials.brandPerformance.map((row) => (
                  <tr key={row.name}>
                    <td className="py-2.5 font-medium text-forest">{row.name}</td>
                    <td className="py-2.5 tabular-nums">{row.orders}</td>
                    <td className="py-2.5 text-right font-medium tabular-nums text-forest">
                      {formatCurrencyInr(row.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="border border-stone-border bg-surface p-6">
          <h2 className="font-serif text-2xl text-forest">Category Catalog Performance</h2>
          {financials.categoryPerformance.length === 0 ? (
            <EmptyState
              className="mt-4"
              title="No catalog items submitted yet"
              description="Product counts and publication conversion by category appear here."
            />
          ) : (
            <table className="mt-4 w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-stone-border text-stone-muted">
                  <th className="py-2">Product Category</th>
                  <th className="py-2">Total Products</th>
                  <th className="py-2 text-right">Published Live</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/60">
                {financials.categoryPerformance.map(([cat, stats]) => (
                  <tr key={cat}>
                    <td className="py-2.5 font-medium text-forest">{cat}</td>
                    <td className="py-2.5 tabular-nums">{stats.count}</td>
                    <td className="py-2.5 text-right tabular-nums text-forest">
                      {stats.published}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
