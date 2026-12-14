import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Settings,
  ShoppingBag,
  Trash2,
  User,
} from 'lucide-react';
import {
  Badge,
  Button,
  ButtonLink,
  EditorialImage,
  SectionHeading,
} from '@/components/common';
import { MetricCard } from '@/components/cards';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { FormField, PasswordField } from '@/components/forms';
import { PageContainer } from '@/components/layout';
import { ModalDialog } from '@/components/modals';
import { ROUTES } from '@/constants';
import { useAuth, useCart, useCurrency, useDocumentTitle, useWishlist } from '@/hooks';
import { customerService } from '@/services';
import type { CustomerAddress, CustomerOrderSummary } from '@/types';
import {
  cn,
  validatePasswordStrength,
  validatePhoneNumber,
} from '@/utils';
import { AddressBookSection } from './AddressBookSection';

type AccountTab =
  | 'overview'
  | 'profile'
  | 'orders'
  | 'addresses'
  | 'wishlist'
  | 'settings';

const SIDEBAR_TABS: Array<{ id: AccountTab; label: string; icon: typeof User }> = [
  { id: 'overview', label: 'Account Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'orders', label: 'My Orders', icon: Package },
  { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'settings', label: 'Account Settings', icon: Settings },
];

export function CustomerAccountPage() {
  useDocumentTitle('My Account');
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, profile, signOut, updateProfile, updatePassword } = useAuth();
  const { addItem } = useCart();
  const { formatPrice } = useCurrency();
  const { savedProducts, removeFromWishlist } = useWishlist();

  const tabParam = searchParams.get('tab') as AccountTab | null;
  const activeTab: AccountTab = SIDEBAR_TABS.some((t) => t.id === tabParam)
    ? tabParam!
    : 'overview';

  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [orders, setOrders] = useState<CustomerOrderSummary[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<CustomerOrderSummary | null>(null);

  // Profile form state
  const [profileName, setProfileName] = useState(profile?.fullName ?? '');
  const [profilePhone, setProfilePhone] = useState(profile?.phone ?? '');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Change password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  useEffect(() => {
    setProfileName(profile?.fullName ?? '');
    setProfilePhone(profile?.phone ?? '');
  }, [profile?.fullName, profile?.phone]);

  const loadAddresses = useCallback(async () => {
    if (!user) return;
    setIsLoadingAddresses(true);
    try {
      const list = await customerService.listAddresses(user.id);
      setAddresses(list);
    } catch {
      setAddresses([]);
    } finally {
      setIsLoadingAddresses(false);
    }
  }, [user]);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setIsLoadingOrders(true);
    try {
      const list = await customerService.listCustomerOrders(user.id);
      setOrders(list);
    } catch {
      setOrders([]);
    } finally {
      setIsLoadingOrders(false);
    }
  }, [user]);

  useEffect(() => {
    void loadAddresses();
    void loadOrders();
  }, [loadAddresses, loadOrders]);

  function selectTab(tab: AccountTab) {
    setSearchParams(tab === 'overview' ? {} : { tab });
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    if (!profileName.trim()) {
      setProfileError('Full name is required.');
      return;
    }
    if (profilePhone.trim()) {
      const phoneErr = validatePhoneNumber(profilePhone);
      if (phoneErr) {
        setProfileError(phoneErr);
        return;
      }
    }

    setIsSavingProfile(true);
    try {
      await updateProfile({ fullName: profileName, phone: profilePhone });
      setProfileSuccess('Your profile details have been updated.');
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'Unable to update your profile.',
      );
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    const pwdErr = validatePasswordStrength(newPassword);
    if (pwdErr) {
      setPasswordError(pwdErr);
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordSuccess('Your password has been updated.');
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : 'Unable to update password right now.',
      );
    } finally {
      setIsUpdatingPassword(false);
    }
  }

  const displayName = profile?.fullName?.trim() || 'OriginArc Customer';
  const displayEmail = profile?.email || user?.email || '';

  return (
    <PageContainer className="py-12 sm:py-16">
      <div className="border-b border-stone-border pb-6">
        <Badge tone="sand" className="mb-3">
          Customer Account
        </Badge>
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Member Dashboard"
          title={`Welcome, ${displayName}`}
          description="Manage your profile, Indian delivery addresses, saved wishlist, and order history."
        />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Customer Sidebar */}
        <aside aria-label="Customer account navigation" className="lg:col-span-3">
          <div className="border border-stone-border bg-surface p-3">
            <nav aria-label="Account sections">
              <ul className="space-y-1">
                {SIDEBAR_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <li key={tab.id}>
                      <button
                        type="button"
                        onClick={() => selectTab(tab.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'flex min-h-[2.75rem] w-full items-center gap-3 border-l-2 px-3.5 font-sans text-xs font-medium tracking-wide transition-colors',
                          isActive
                            ? 'border-terracotta bg-sand/60 text-forest'
                            : 'border-transparent text-stone-muted hover:bg-sand/30 hover:text-forest',
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{tab.label}</span>
                      </button>
                    </li>
                  );
                })}
                <li className="border-t border-stone-border pt-2">
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="flex min-h-[2.75rem] w-full items-center gap-3 border-l-2 border-transparent px-3.5 font-sans text-xs font-medium tracking-wide text-stone-muted transition-colors hover:bg-sand/30 hover:text-status-danger"
                  >
                    <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        </aside>

        {/* Main Content Panel */}
        <div className="min-w-0 lg:col-span-9">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-3">
                <MetricCard
                  label="Total Orders"
                  value={String(orders.length)}
                  helper="Orders placed through OriginArc"
                />
                <MetricCard
                  label="Wishlist Pieces"
                  value={String(savedProducts.length)}
                  helper="Saved garments & accessories"
                />
                <MetricCard
                  label="Saved Addresses"
                  value={String(addresses.length)}
                  helper="Delivery addresses in your book"
                />
              </div>

              <div className="border border-stone-border bg-surface p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-border pb-4">
                  <h2 className="font-serif text-2xl text-forest">Account Details</h2>
                  <button
                    type="button"
                    onClick={() => selectTab('profile')}
                    className="font-sans text-xs font-medium uppercase tracking-wideLabel text-terracotta hover:underline"
                  >
                    Edit Profile
                  </button>
                </div>
                <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="font-sans text-xs uppercase tracking-wideLabel text-stone-muted">
                      Name
                    </dt>
                    <dd className="mt-1 font-medium text-forest">{displayName}</dd>
                  </div>
                  <div>
                    <dt className="font-sans text-xs uppercase tracking-wideLabel text-stone-muted">
                      Email
                    </dt>
                    <dd className="mt-1 font-medium text-forest">{displayEmail}</dd>
                  </div>
                  <div>
                    <dt className="font-sans text-xs uppercase tracking-wideLabel text-stone-muted">
                      Phone
                    </dt>
                    <dd className="mt-1 font-medium text-forest">
                      {profile?.phone || 'Not added yet'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="border border-stone-border bg-surface p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-border pb-4">
                  <h2 className="font-serif text-2xl text-forest">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => selectTab('orders')}
                    className="font-sans text-xs font-medium uppercase tracking-wideLabel text-terracotta hover:underline"
                  >
                    View All Orders
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="mt-4 font-sans text-sm text-stone-muted">
                    You have not placed any orders yet. Explore The Conscious Edit to discover
                    circular garments.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-stone-border">
                    {orders.slice(0, 3).map((order) => (
                      <li
                        key={order.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div>
                          <p className="font-medium text-forest">{order.orderNumber}</p>
                          <p className="text-xs text-stone-muted">
                            {new Date(order.orderDate).toLocaleDateString('en-IN')}
                          </p>
                        </div>
                        <span className="font-medium text-forest tabular-nums">
                          {formatPrice(order.totalInr)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="border border-stone-border bg-surface p-6 sm:p-8">
              <div className="border-b border-stone-border pb-4">
                <h2 className="font-serif text-3xl text-forest">My Profile</h2>
                <p className="mt-1 font-sans text-xs text-stone-muted">
                  Update your name and phone number stored in your OriginArc profile.
                </p>
              </div>

              {profileError && (
                <AlertBanner
                  tone="error"
                  className="mt-5"
                  title="Update Notice"
                  description={profileError}
                />
              )}
              {profileSuccess && (
                <AlertBanner
                  tone="success"
                  className="mt-5"
                  title="Profile Updated"
                  description={profileSuccess}
                />
              )}

              <form noValidate onSubmit={(e) => void handleProfileSubmit(e)} className="mt-6 max-w-lg space-y-5">
                <FormField
                  label="Full Name"
                  name="profile-name"
                  autoComplete="name"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                />

                <FormField
                  label="Email Address"
                  name="profile-email"
                  type="email"
                  disabled
                  hint="Email is managed by Supabase Auth."
                  value={displayEmail}
                />

                <FormField
                  label="Phone Number"
                  name="profile-phone"
                  type="tel"
                  autoComplete="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />

                <Button type="submit" variant="primary" disabled={isSavingProfile}>
                  {isSavingProfile ? 'Saving Changes...' : 'Save Profile'}
                </Button>
              </form>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="border-b border-stone-border pb-4">
                <h2 className="font-serif text-3xl text-forest">My Orders</h2>
                <p className="mt-1 font-sans text-xs text-stone-muted">
                  Track OriginArc purchases, payment status, and vendor-split fulfilment in INR.
                </p>
              </div>

              {isLoadingOrders ? (
                <p className="font-sans text-sm text-stone-muted">Loading orders...</p>
              ) : orders.length === 0 ? (
                <EmptyState
                  eyebrow="Order History"
                  title="No orders placed yet"
                  description="When live checkout is completed in subsequent steps, every order number, date, product summary, INR total, payment status, and fulfilment status will appear here."
                  action={
                    <ButtonLink to={ROUTES.public.shop} variant="primary">
                      Explore Shop All
                    </ButtonLink>
                  }
                />
              ) : (
                <div className="overflow-x-auto border border-stone-border bg-surface">
                  <table className="w-full text-left text-sm">
                    <caption className="sr-only">Customer order history</caption>
                    <thead className="border-b border-stone-border bg-sand/50 font-sans text-[0.6875rem] uppercase tracking-editorial text-forest">
                      <tr>
                        <th scope="col" className="px-4 py-3">Order</th>
                        <th scope="col" className="px-4 py-3">Date</th>
                        <th scope="col" className="px-4 py-3">Products</th>
                        <th scope="col" className="px-4 py-3">Total</th>
                        <th scope="col" className="px-4 py-3">Payment</th>
                        <th scope="col" className="px-4 py-3">Fulfilment</th>
                        <th scope="col" className="px-4 py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-border">
                      {orders.map((order) => (
                        <tr key={order.id}>
                          <td className="px-4 py-3 font-medium text-forest">{order.orderNumber}</td>
                          <td className="px-4 py-3 text-stone-muted">
                            {new Date(order.orderDate).toLocaleDateString('en-IN')}
                          </td>
                          <td className="px-4 py-3 text-stone-muted">{order.productsSummary}</td>
                          <td className="px-4 py-3 font-medium text-forest tabular-nums">
                            {formatPrice(order.totalInr)}
                          </td>
                          <td className="px-4 py-3">
                            <Badge tone="sand">{order.paymentStatus}</Badge>
                          </td>
                          <td className="px-4 py-3">
                            <Badge tone="neutral">{order.fulfilmentStatus}</Badge>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(order)}
                              className="font-sans text-xs font-medium text-terracotta hover:underline"
                            >
                              View Order Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'addresses' && user && (
            <AddressBookSection
              userId={user.id}
              addresses={addresses}
              isLoading={isLoadingAddresses}
              onRefresh={loadAddresses}
            />
          )}

          {activeTab === 'wishlist' && (
            <div className="space-y-6">
              <div className="border-b border-stone-border pb-4">
                <h2 className="font-serif text-3xl text-forest">Wishlist</h2>
                <p className="mt-1 font-sans text-xs text-stone-muted">
                  Saved pieces ready to move into your shopping bag.
                </p>
              </div>

              {savedProducts.length === 0 ? (
                <EmptyState
                  eyebrow="Saved Collection"
                  title="Your wishlist is empty"
                  description="Save garments from Shop All or The Conscious Edit to revisit them here anytime."
                  action={
                    <ButtonLink to={ROUTES.public.shop} variant="primary">
                      Browse Catalog
                    </ButtonLink>
                  }
                />
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {savedProducts.map((product) => (
                    <article
                      key={product.id}
                      className="flex flex-col border border-stone-border bg-surface"
                    >
                      <div className="aspect-[3/4] overflow-hidden bg-sand/40">
                        <EditorialImage
                          src={product.image}
                          alt={product.imageAlt}
                          fallbackLabel={product.brandName}
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <p className="font-sans text-[0.65rem] uppercase tracking-editorial text-terracotta">
                            {product.brandName}
                          </p>
                          <h3 className="mt-1 font-serif text-xl text-forest">{product.title}</h3>
                          <p className="mt-2 font-sans text-sm font-medium text-forest tabular-nums">
                            {formatPrice(product.priceInr)}
                          </p>
                        </div>

                        <div className="mt-4 flex gap-2 border-t border-stone-border pt-3">
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            className="flex-1"
                            onClick={() => addItem(product)}
                          >
                            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                            Add to Bag
                          </Button>
                          <button
                            type="button"
                            onClick={() => void removeFromWishlist(product.slug)}
                            aria-label={`Remove ${product.title} from wishlist`}
                            className="inline-flex min-h-[2.25rem] min-w-[2.25rem] items-center justify-center border border-stone-border text-stone-muted hover:text-status-danger"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-8">
              <div className="border border-stone-border bg-surface p-6 sm:p-8">
                <div className="border-b border-stone-border pb-4">
                  <h2 className="font-serif text-3xl text-forest">Change Password</h2>
                  <p className="mt-1 font-sans text-xs text-stone-muted">
                    Update your Supabase Auth password securely.
                  </p>
                </div>

                {passwordError && (
                  <AlertBanner
                    tone="error"
                    className="mt-5"
                    title="Password Notice"
                    description={passwordError}
                  />
                )}
                {passwordSuccess && (
                  <AlertBanner
                    tone="success"
                    className="mt-5"
                    title="Password Updated"
                    description={passwordSuccess}
                  />
                )}

                <form noValidate onSubmit={(e) => void handlePasswordSubmit(e)} className="mt-6 max-w-md space-y-5">
                  <PasswordField
                    label="New Password"
                    name="account-new-password"
                    autoComplete="new-password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <PasswordField
                    label="Confirm New Password"
                    name="account-confirm-password"
                    autoComplete="new-password"
                    required
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                  />
                  <Button type="submit" variant="primary" disabled={isUpdatingPassword}>
                    {isUpdatingPassword ? 'Updating Password...' : 'Update Password'}
                  </Button>
                </form>
              </div>

              <div className="border border-stone-border bg-surface p-6 sm:p-8">
                <h2 className="font-serif text-2xl text-forest">Account Information</h2>
                <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="font-sans text-xs uppercase tracking-wideLabel text-stone-muted">
                      Role
                    </dt>
                    <dd className="mt-1 font-medium capitalize text-forest">
                      {profile?.role ?? 'customer'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-sans text-xs uppercase tracking-wideLabel text-stone-muted">
                      Email
                    </dt>
                    <dd className="mt-1 font-medium text-forest">{displayEmail}</dd>
                  </div>
                  <div>
                    <dt className="font-sans text-xs uppercase tracking-wideLabel text-stone-muted">
                      Member Since
                    </dt>
                    <dd className="mt-1 font-medium text-forest">
                      {profile?.createdAt
                        ? new Date(profile.createdAt).toLocaleDateString('en-IN')
                        : '—'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-6 border-t border-stone-border pt-5">
                  <Button type="button" variant="secondary" onClick={() => void signOut()}>
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Logout of OriginArc
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ModalDialog
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order ${selectedOrder.orderNumber}` : 'Order Details'}
        subtitle="OriginArc Order Summary"
      >
        {selectedOrder && (
          <div className="space-y-4 text-sm">
            <p className="text-stone-muted">{selectedOrder.productsSummary}</p>
            <div className="flex justify-between border-t border-stone-border pt-3">
              <span className="text-stone-muted">Total Amount</span>
              <span className="font-medium text-forest tabular-nums">
                {formatPrice(selectedOrder.totalInr)}
              </span>
            </div>
          </div>
        )}
      </ModalDialog>
    </PageContainer>
  );
}
