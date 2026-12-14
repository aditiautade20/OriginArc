import { useEffect, useMemo, useState } from 'react';
import { Badge, SectionHeading } from '@/components/common';
import { MetricCard } from '@/components/cards';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { useDocumentTitle } from '@/hooks';
import { adminService, isSupabaseConfigured } from '@/services';
import type { AdminOrderRecord, AdminPaymentRecord } from '@/types';
import { formatCurrencyInr, mapAuthErrorToFriendlyMessage } from '@/utils';

export function AdminPaymentsPage() {
  useDocumentTitle('Payments & Payouts');
  const configured = isSupabaseConfigured();

  const [payments, setPayments] = useState<AdminPaymentRecord[]>([]);
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [razorpayReady, setRazorpayReady] = useState(false);
  const [isLoading, setIsLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    void Promise.all([
      adminService.listPaymentsForAdmin().catch(() => []),
      adminService.listAllOrdersForAdmin().catch(() => []),
      adminService.getPlatformSettings().catch(() => null),
    ])
      .then(([payRows, ordRows, settings]) => {
        setPayments(payRows);
        setOrders(ordRows);
        setRazorpayReady(Boolean(settings?.razorpayIntegrated));
      })
      .catch((err) => setError(mapAuthErrorToFriendlyMessage(err)))
      .finally(() => setIsLoading(false));
  }, [configured]);

  const summary = useMemo(() => {
    const captured = payments
      .filter((p) => p.status === 'Captured')
      .reduce((sum, p) => sum + p.amountInr, 0);
    const pending = payments
      .filter((p) => p.status === 'Pending' || p.status === 'Authorized')
      .reduce((sum, p) => sum + p.amountInr, 0);
    const failed = payments.filter((p) => p.status === 'Failed').length;
    const refunded = payments
      .filter((p) => p.status === 'Refunded')
      .reduce((sum, p) => sum + p.amountInr, 0);

    const vendorSplits = orders.flatMap((o) => o.vendorOrders);
    const commissionTotal = vendorSplits.reduce(
      (sum, vo) => sum + vo.platformCommissionInr,
      0,
    );
    const payoutDueTotal = vendorSplits.reduce(
      (sum, vo) => sum + vo.brandPayoutDueInr,
      0,
    );

    return {
      totalTransactions: payments.length,
      captured,
      pending,
      failed,
      refunded,
      commissionTotal,
      payoutDueTotal,
      vendorSplits,
    };
  }, [orders, payments]);

  return (
    <div className="space-y-8">
      <div className="border-b border-stone-border pb-6">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Financial Governance"
          title="Payments &amp; Brand Payouts"
          description="Inspect verified customer transactions, refunds, platform commissions, and brand settlement schedules. Transactions are never fabricated."
        />
      </div>

      <AlertBanner
        tone={razorpayReady ? 'info' : 'warning'}
        title={
          razorpayReady
            ? 'Payment Verification Mode Active'
            : 'Razorpay Payment Processing Awaiting Live Integration'
        }
        description="Live customer checkout and automated payout disbursements require verified server-side Razorpay webhook configuration and Route/marketplace settlement credentials. Orders are never marked Paid without server-verified capture."
      />

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to read real payment and payout ledger tables."
        />
      )}

      {error && <AlertBanner tone="warning" title="Ledger Notice" description={error} />}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricCard
          label="Captured Payments"
          value={!configured ? '—' : isLoading ? '…' : formatCurrencyInr(summary.captured)}
          helper={`${summary.totalTransactions} ledger record(s)`}
        />
        <MetricCard
          label="Pending Payments"
          value={!configured ? '—' : isLoading ? '…' : formatCurrencyInr(summary.pending)}
          helper="Unverified / authorized"
        />
        <MetricCard
          label="Failed Attempts"
          value={!configured ? '—' : isLoading ? '…' : String(summary.failed)}
          helper="Declined gateway events"
        />
        <MetricCard
          label="Refunds"
          value={!configured ? '—' : isLoading ? '…' : formatCurrencyInr(summary.refunded)}
          helper="Verified refunded INR"
        />
        <MetricCard
          label="Platform Commission"
          value={
            !configured ? '—' : isLoading ? '…' : formatCurrencyInr(summary.commissionTotal)
          }
          helper="Calculated on vendor splits"
        />
        <MetricCard
          label="Brand Payouts Due"
          value={
            !configured ? '—' : isLoading ? '…' : formatCurrencyInr(summary.payoutDueTotal)
          }
          helper="Net vendor settlement"
        />
      </div>

      {/* Payments Table */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-forest">Customer Payment Ledger</h2>
        {payments.length === 0 ? (
          <EmptyState
            eyebrow="Payments"
            title="No payment transactions recorded yet"
            description="Verified payment capture events from checkout will populate here automatically."
          />
        ) : (
          <div className="overflow-x-auto border border-stone-border bg-surface">
            <table className="w-full min-w-[48rem] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-stone-border bg-sand/40 font-semibold uppercase tracking-editorial text-forest">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Provider Ref</th>
                  <th className="px-4 py-3">Amount (INR)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Verified At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/70">
                {payments.map((pay) => (
                  <tr key={pay.id}>
                    <td className="px-4 py-3 font-mono font-medium text-forest">
                      {pay.orderNumber ?? pay.orderId}
                    </td>
                    <td className="px-4 py-3 uppercase text-stone-muted">{pay.provider}</td>
                    <td className="px-4 py-3 font-mono text-stone-subtle">
                      {pay.providerPaymentId ?? 'Awaiting gateway ID'}
                    </td>
                    <td className="px-4 py-3 font-medium tabular-nums text-forest">
                      {formatCurrencyInr(pay.amountInr)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={pay.status === 'Captured' ? 'forest' : 'sand'}>
                        {pay.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-stone-muted">
                      {pay.verifiedAt
                        ? new Date(pay.verifiedAt).toLocaleString('en-IN')
                        : 'Not verified'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Brand Payout Records */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-forest">Brand Partner Payout Records</h2>
        {summary.vendorSplits.length === 0 ? (
          <EmptyState
            eyebrow="Settlements"
            title="No brand payout records yet"
            description="Per-brand commission deductions and settlement dues appear automatically as multi-brand orders are fulfilled."
          />
        ) : (
          <div className="overflow-x-auto border border-stone-border bg-surface">
            <table className="w-full min-w-[48rem] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-stone-border bg-sand/40 font-semibold uppercase tracking-editorial text-forest">
                  <th className="px-4 py-3">Vendor Split ID</th>
                  <th className="px-4 py-3">Brand</th>
                  <th className="px-4 py-3">Gross Subtotal</th>
                  <th className="px-4 py-3">Commission</th>
                  <th className="px-4 py-3">Net Brand Due</th>
                  <th className="px-4 py-3">Payout Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/70">
                {summary.vendorSplits.map((vo) => (
                  <tr key={vo.id}>
                    <td className="px-4 py-3 font-mono text-forest">{vo.vendorOrderNumber}</td>
                    <td className="px-4 py-3 font-medium text-forest">{vo.brandName}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatCurrencyInr(vo.subtotalInr)}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-muted">
                      {formatCurrencyInr(vo.platformCommissionInr)} ({vo.commissionRatePct}%)
                    </td>
                    <td className="px-4 py-3 font-medium tabular-nums text-forest">
                      {formatCurrencyInr(vo.brandPayoutDueInr)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={vo.payoutStatus === 'Settled' ? 'forest' : 'sand'}>
                        {vo.payoutStatus}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
