import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Search, UserCheck, UserX } from 'lucide-react';
import { Badge, Button, SectionHeading } from '@/components/common';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { ModalDialog } from '@/components/modals';
import { useDocumentTitle } from '@/hooks';
import { adminService, isSupabaseConfigured } from '@/services';
import type { AdminCustomerRecord, AdminOrderRecord } from '@/types';
import { formatCurrencyInr, mapAuthErrorToFriendlyMessage } from '@/utils';

export function AdminCustomersPage() {
  useDocumentTitle('Customer Management');
  const configured = isSupabaseConfigured();

  const [customers, setCustomers] = useState<AdminCustomerRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [isLoading, setIsLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedCustomer, setSelectedCustomer] = useState<AdminCustomerRecord | null>(null);
  const [customerOrders, setCustomerOrders] = useState<AdminOrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);

  const loadCustomers = useCallback(async () => {
    if (!configured) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const list = await adminService.listCustomersForAdmin();
      setCustomers(list);
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [configured]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const filteredCustomers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter !== 'all' && c.accountStatus !== statusFilter) return false;
      if (q) {
        const hay = `${c.fullName ?? ''} ${c.email} ${c.phone ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [customers, searchTerm, statusFilter]);

  async function openCustomerDetails(customer: AdminCustomerRecord) {
    setSelectedCustomer(customer);
    setLoadingOrders(true);
    try {
      const ords = await adminService.listCustomerOrdersForAdmin(customer.id);
      setCustomerOrders(ords);
    } catch {
      setCustomerOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  }

  async function handleToggleStatus(customer: AdminCustomerRecord) {
    const nextStatus = customer.accountStatus === 'active' ? 'suspended' : 'active';
    setActingId(customer.id);
    setError(null);
    setNotice(null);
    try {
      await adminService.setCustomerAccountStatus(customer.id, customer.email, nextStatus);
      setNotice(`Customer ${customer.email} account marked "${nextStatus}".`);
      await loadCustomers();
      if (selectedCustomer?.id === customer.id) {
        setSelectedCustomer((prev) =>
          prev ? { ...prev, accountStatus: nextStatus } : null,
        );
      }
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
          eyebrow="Community Directory"
          title="Customer Management"
          description="Inspect registered customer accounts, order histories, and account access states. Credentials and authentication secrets are never exposed."
        />
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to view customer records."
        />
      )}

      {notice && <AlertBanner tone="success" title="Account Updated" description={notice} />}
      {error && <AlertBanner tone="warning" title="Notice" description={error} />}

      <div className="flex flex-col gap-4 border border-stone-border bg-surface p-5 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <label htmlFor="admin-customers-search" className="sr-only">
            Search customers
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-muted"
            aria-hidden="true"
          />
          <input
            id="admin-customers-search"
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search customer name, email, or phone..."
            className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster pl-9 pr-3 text-sm text-forest"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(['all', 'active', 'suspended'] as const).map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={statusFilter === status}
              onClick={() => setStatusFilter(status)}
              className={`min-h-[2.25rem] border px-3 text-xs capitalize ${
                statusFilter === status
                  ? 'border-forest bg-forest text-alabaster'
                  : 'border-stone-border bg-alabaster text-forest hover:border-forest'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="border border-stone-border bg-surface p-10 text-center font-sans text-sm text-stone-muted">
          Loading customer directory...
        </div>
      ) : filteredCustomers.length === 0 ? (
        <EmptyState
          eyebrow="Customers"
          title="No customer accounts found"
          description="Registered customer profiles created through Supabase Auth appear here automatically."
        />
      ) : (
        <div className="overflow-x-auto border border-stone-border bg-surface">
          <table className="w-full min-w-[54rem] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-stone-border bg-sand/40 font-semibold uppercase tracking-editorial text-forest">
                <th className="px-4 py-3">Customer Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Registration Date</th>
                <th className="px-4 py-3">Total Orders</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/70">
              {filteredCustomers.map((customer) => (
                <tr key={customer.id} className="hover:bg-alabaster/60">
                  <td className="px-4 py-3 font-medium text-forest">
                    {customer.fullName || 'Unnamed Customer'}
                  </td>
                  <td className="px-4 py-3 text-stone-muted">{customer.email}</td>
                  <td className="px-4 py-3 text-stone-muted">
                    {new Date(customer.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-4 py-3 font-medium tabular-nums text-forest">
                    {customer.orderCount}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={customer.accountStatus === 'active' ? 'forest' : 'warning'}>
                      {customer.accountStatus}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => void openCustomerDetails(customer)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Profile</span>
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={actingId === customer.id}
                        onClick={() => void handleToggleStatus(customer)}
                      >
                        {customer.accountStatus === 'active' ? (
                          <>
                            <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Suspend</span>
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Reactivate</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ModalDialog
        isOpen={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={selectedCustomer?.fullName || 'Customer Profile'}
        subtitle={selectedCustomer?.email}
        className="w-[min(94dvw,52rem)]"
      >
        {selectedCustomer && (
          <div className="space-y-6 text-xs">
            <div className="grid gap-4 border-b border-stone-border pb-4 sm:grid-cols-3">
              <div>
                <p className="uppercase tracking-wideLabel text-stone-muted">Phone</p>
                <p className="mt-1 text-forest">{selectedCustomer.phone || '—'}</p>
              </div>
              <div>
                <p className="uppercase tracking-wideLabel text-stone-muted">Registered</p>
                <p className="mt-1 text-forest">
                  {new Date(selectedCustomer.createdAt).toLocaleDateString('en-IN')}
                </p>
              </div>
              <div>
                <p className="uppercase tracking-wideLabel text-stone-muted">Account Status</p>
                <div className="mt-1">
                  <Badge
                    tone={selectedCustomer.accountStatus === 'active' ? 'forest' : 'warning'}
                  >
                    {selectedCustomer.accountStatus}
                  </Badge>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-serif text-lg text-forest">Order History</h3>
              {loadingOrders ? (
                <p className="mt-2 text-stone-muted">Loading customer orders...</p>
              ) : customerOrders.length === 0 ? (
                <p className="mt-2 text-stone-muted">
                  This customer has not placed any marketplace orders yet.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-stone-border border-t border-stone-border">
                  {customerOrders.map((ord) => (
                    <li key={ord.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <span className="font-mono font-medium text-forest">
                          {ord.orderNumber}
                        </span>
                        <span className="ml-2 text-stone-muted">
                          {new Date(ord.placedAt).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      <span className="font-medium tabular-nums text-forest">
                        {formatCurrencyInr(ord.totalInr)} · {ord.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
