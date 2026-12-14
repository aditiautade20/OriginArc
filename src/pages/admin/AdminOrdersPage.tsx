import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Search } from 'lucide-react';
import { Badge, Button, SectionHeading } from '@/components/common';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { ModalDialog } from '@/components/modals';
import { useDocumentTitle } from '@/hooks';
import { adminService, isSupabaseConfigured } from '@/services';
import type {
  AdminOrderRecord,
  FulfilmentStatus,
  OrderOverallStatus,
} from '@/types';
import { formatCurrencyInr, mapAuthErrorToFriendlyMessage } from '@/utils';

const ORDER_FILTERS: Array<'All Orders' | OrderOverallStatus> = [
  'All Orders',
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Refunded',
];

const FULFILMENT_STATUSES: FulfilmentStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export function AdminOrdersPage() {
  useDocumentTitle('Order Management');
  const configured = isSupabaseConfigured();
  const [searchParams] = useSearchParams();
  const initialBrandId = searchParams.get('brand') ?? '';

  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'All Orders' | OrderOverallStatus>('All Orders');
  const [searchTerm, setSearchTerm] = useState('');
  const [brandFilterId] = useState(initialBrandId);
  const [isLoading, setIsLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedOrder, setSelectedOrder] = useState<AdminOrderRecord | null>(null);
  const [parentStatusDraft, setParentStatusDraft] = useState<OrderOverallStatus>('Pending');
  const [parentFulfilmentDraft, setParentFulfilmentDraft] =
    useState<FulfilmentStatus>('Pending');
  const [actingId, setActingId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!configured) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const list = await adminService.listAllOrdersForAdmin();
      setOrders(list);
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [configured]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'All Orders' && o.status !== statusFilter) return false;
      if (
        brandFilterId &&
        !o.vendorOrders.some((vo) => vo.brandId === brandFilterId)
      ) {
        return false;
      }
      if (q) {
        const hay = `${o.orderNumber} ${o.customerEmail} ${o.customerName ?? ''} ${o.vendorOrders.map((vo) => `${vo.brandName} ${vo.vendorOrderNumber}`).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [brandFilterId, orders, searchTerm, statusFilter]);

  function openOrderDetails(order: AdminOrderRecord) {
    setSelectedOrder(order);
    setParentStatusDraft(order.status);
    setParentFulfilmentDraft(order.fulfilmentStatus);
    setNotice(null);
  }

  async function handleSaveParentStatus() {
    if (!selectedOrder) return;
    setActingId(selectedOrder.id);
    setError(null);
    try {
      await adminService.updateOrderStatusByAdmin({
        orderId: selectedOrder.id,
        orderNumber: selectedOrder.orderNumber,
        status: parentStatusDraft,
        fulfilmentStatus: parentFulfilmentDraft,
      });
      setNotice(`Order ${selectedOrder.orderNumber} updated cleanly.`);
      await loadOrders();
      setSelectedOrder((prev) =>
        prev
          ? {
              ...prev,
              status: parentStatusDraft,
              fulfilmentStatus: parentFulfilmentDraft,
            }
          : null,
      );
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setActingId(null);
    }
  }

  async function handleUpdateVendorFulfilment(
    vendorOrderId: string,
    vendorOrderNumber: string,
    fulfilmentStatus: FulfilmentStatus,
  ) {
    setActingId(vendorOrderId);
    setError(null);
    try {
      await adminService.updateVendorOrderFulfilment({
        vendorOrderId,
        vendorOrderNumber,
        fulfilmentStatus,
      });
      setNotice(`Vendor split ${vendorOrderNumber} updated to "${fulfilmentStatus}".`);
      await loadOrders();
      setSelectedOrder((prev) =>
        prev
          ? {
              ...prev,
              vendorOrders: prev.vendorOrders.map((vo) =>
                vo.id === vendorOrderId ? { ...vo, fulfilmentStatus } : vo,
              ),
            }
          : null,
      );
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setActingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-stone-border pb-6">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Multi-Brand Order Oversight"
          title="Orders &amp; Vendor Splits"
          description="Monitor parent customer orders alongside per-brand vendor_orders fulfilment splits. Only verified order records appear here."
        />
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to inspect live multi-brand orders."
        />
      )}

      {notice && <AlertBanner tone="success" title="Order Updated" description={notice} />}
      {error && <AlertBanner tone="warning" title="Order Notice" description={error} />}

      <div className="space-y-4 border border-stone-border bg-surface p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <label htmlFor="admin-orders-search" className="sr-only">
              Search orders
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-muted"
              aria-hidden="true"
            />
            <input
              id="admin-orders-search"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search order ID, vendor split, or customer..."
              className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster pl-9 pr-3 text-sm text-forest"
            />
          </div>

          <p className="font-sans text-xs uppercase tracking-wideLabel text-stone-muted">
            <strong className="text-forest">{filteredOrders.length}</strong> order(s)
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Order status filters">
          {ORDER_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              aria-pressed={statusFilter === filter}
              onClick={() => setStatusFilter(filter)}
              className={`min-h-[2.25rem] border px-3 text-xs ${
                statusFilter === filter
                  ? 'border-forest bg-forest text-alabaster'
                  : 'border-stone-border bg-alabaster text-forest hover:border-forest'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="border border-stone-border bg-surface p-10 text-center font-sans text-sm text-stone-muted">
          Loading multi-brand orders...
        </div>
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          eyebrow="Multi-Brand Orders"
          title="No marketplace orders placed yet"
          description="When customer checkout is completed, each parent order and its isolated per-brand vendor_orders splits appear here for end-to-end oversight."
        />
      ) : (
        <div className="overflow-x-auto border border-stone-border bg-surface">
          <table className="w-full min-w-[58rem] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-stone-border bg-sand/40 font-semibold uppercase tracking-editorial text-forest">
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Order Date</th>
                <th className="px-4 py-3">Items &amp; Brands</th>
                <th className="px-4 py-3">Total Amount</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Fulfilment</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/70">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-alabaster/60">
                  <td className="px-4 py-3 font-mono font-medium text-forest">
                    {order.orderNumber}
                  </td>
                  <td className="px-4 py-3">
                    <span className="block font-medium text-forest">
                      {order.customerName || 'Customer'}
                    </span>
                    <span className="text-stone-muted">{order.customerEmail}</span>
                  </td>
                  <td className="px-4 py-3 text-stone-muted">
                    {new Date(order.placedAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-4 py-3 text-stone-muted">
                    {order.itemsCount} item(s) · {order.vendorOrders.length} brand split(s)
                  </td>
                  <td className="px-4 py-3 font-medium tabular-nums text-forest">
                    {formatCurrencyInr(order.totalInr)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={order.paymentStatus === 'Paid' ? 'forest' : 'sand'}>
                      {order.paymentStatus}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone="neutral">{order.fulfilmentStatus}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => openOrderDetails(order)}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Inspect</span>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Multi-Brand Consolidated & Split Order Modal */}
      <ModalDialog
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order ${selectedOrder?.orderNumber ?? ''}`}
        subtitle={
          selectedOrder
            ? `${selectedOrder.customerEmail} · Placed ${new Date(
                selectedOrder.placedAt,
              ).toLocaleString('en-IN')}`
            : undefined
        }
        className="w-[min(95dvw,60rem)]"
      >
        {selectedOrder && (
          <div className="space-y-6 text-xs">
            <div className="grid gap-4 border-b border-stone-border pb-4 sm:grid-cols-3">
              <div>
                <p className="font-semibold uppercase tracking-wideLabel text-stone-muted">
                  Shipping Address
                </p>
                <p className="mt-1 text-forest">
                  {selectedOrder.shippingAddress.fullName || selectedOrder.customerName || '—'}
                </p>
                <p className="text-stone-muted">
                  {[
                    selectedOrder.shippingAddress.houseFlat,
                    selectedOrder.shippingAddress.street,
                    selectedOrder.shippingAddress.city,
                    selectedOrder.shippingAddress.state,
                    selectedOrder.shippingAddress.pinCode,
                  ]
                    .filter(Boolean)
                    .join(', ') || 'No address payload'}
                </p>
              </div>
              <div>
                <p className="font-semibold uppercase tracking-wideLabel text-stone-muted">
                  Payment &amp; Totals
                </p>
                <p className="mt-1 font-medium text-forest tabular-nums">
                  Total: {formatCurrencyInr(selectedOrder.totalInr)} ({selectedOrder.paymentStatus})
                </p>
                <p className="text-stone-muted tabular-nums">
                  Subtotal: {formatCurrencyInr(selectedOrder.subtotalInr)} · Shipping:{' '}
                  {formatCurrencyInr(selectedOrder.shippingInr)}
                </p>
              </div>
              <div className="space-y-2">
                <p className="font-semibold uppercase tracking-wideLabel text-stone-muted">
                  Parent Order Status
                </p>
                <div className="flex gap-2">
                  <select
                    value={parentStatusDraft}
                    onChange={(e) => setParentStatusDraft(e.target.value as OrderOverallStatus)}
                    className="min-h-[2.1rem] flex-1 border border-stone-border bg-alabaster px-2 text-forest"
                  >
                    {ORDER_FILTERS.filter((s) => s !== 'All Orders').map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <select
                    value={parentFulfilmentDraft}
                    onChange={(e) => setParentFulfilmentDraft(e.target.value as FulfilmentStatus)}
                    className="min-h-[2.1rem] flex-1 border border-stone-border bg-alabaster px-2 text-forest"
                  >
                    {FULFILMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={actingId === selectedOrder.id}
                  onClick={() => void handleSaveParentStatus()}
                >
                  Save Order State
                </Button>
              </div>
            </div>

            {/* Per-Brand Vendor Order Splits */}
            <div className="space-y-4">
              <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                Separate Multi-Brand Fulfilment Splits ({selectedOrder.vendorOrders.length})
              </p>

              {selectedOrder.vendorOrders.map((vo) => (
                <section
                  key={vo.id}
                  className="space-y-3 border border-stone-border bg-alabaster p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-border pb-3">
                    <div>
                      <p className="font-serif text-lg font-medium text-forest">{vo.brandName}</p>
                      <p className="font-mono text-[0.7rem] text-stone-subtle">
                        Split ID: {vo.vendorOrderNumber} · Payout Status: {vo.payoutStatus}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Fulfilment for ${vo.brandName}`}
                        value={vo.fulfilmentStatus}
                        disabled={actingId === vo.id}
                        onChange={(e) =>
                          void handleUpdateVendorFulfilment(
                            vo.id,
                            vo.vendorOrderNumber,
                            e.target.value as FulfilmentStatus,
                          )
                        }
                        className="min-h-[2.1rem] border border-stone-border bg-surface px-2.5 text-forest"
                      >
                        {FULFILMENT_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-stone-border/70 text-stone-muted">
                        <th className="py-1.5 pr-3">Product</th>
                        <th className="py-1.5 pr-3">SKU</th>
                        <th className="py-1.5 pr-3">Qty</th>
                        <th className="py-1.5 text-right">Line Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-border/50">
                      {vo.items.map((item) => (
                        <tr key={item.id}>
                          <td className="py-1.5 pr-3 font-medium text-forest">
                            {item.productName}{' '}
                            {[item.size, item.color].filter(Boolean).length > 0 && (
                              <span className="text-stone-muted">
                                ({[item.size, item.color].filter(Boolean).join(' / ')})
                              </span>
                            )}
                          </td>
                          <td className="py-1.5 pr-3 font-mono text-stone-subtle">{item.sku}</td>
                          <td className="py-1.5 pr-3 tabular-nums">{item.quantity}</td>
                          <td className="py-1.5 text-right tabular-nums">
                            {formatCurrencyInr(item.lineTotalInr)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="flex flex-wrap justify-between gap-2 border-t border-stone-border/70 pt-2 text-[0.7rem] text-stone-muted">
                    <span>
                      Split Subtotal: {formatCurrencyInr(vo.subtotalInr)} · Platform Commission (
                      {vo.commissionRatePct}%): {formatCurrencyInr(vo.platformCommissionInr)}
                    </span>
                    <span className="font-medium text-forest">
                      Net Brand Payout Due: {formatCurrencyInr(vo.brandPayoutDueInr)}
                    </span>
                  </div>
                </section>
              ))}
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
