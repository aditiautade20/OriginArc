import { useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, Button } from '@/components/common';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { FormField } from '@/components/forms';
import { customerService } from '@/services';
import type { CustomerAddress, CustomerAddressInput } from '@/types';
import {
  mapAuthErrorToFriendlyMessage,
  validatePhoneNumber,
  validatePinCode,
} from '@/utils';

const EMPTY_ADDRESS: CustomerAddressInput = {
  fullName: '',
  phone: '',
  houseFlat: '',
  street: '',
  area: '',
  city: '',
  state: '',
  pinCode: '',
  country: 'India',
  isDefault: false,
};

export interface AddressBookSectionProps {
  userId: string;
  addresses: CustomerAddress[];
  isLoading: boolean;
  onRefresh: () => Promise<void>;
}

export function AddressBookSection({
  userId,
  addresses,
  isLoading,
  onRefresh,
}: AddressBookSectionProps) {
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState<CustomerAddressInput>(EMPTY_ADDRESS);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function openNewForm() {
    setEditingId('new');
    setForm({ ...EMPTY_ADDRESS, isDefault: addresses.length === 0 });
    setFieldErrors({});
    setActionError(null);
    setActionSuccess(null);
  }

  function openEditForm(addr: CustomerAddress) {
    setEditingId(addr.id);
    setForm({
      fullName: addr.fullName,
      phone: addr.phone,
      houseFlat: addr.houseFlat,
      street: addr.street,
      area: addr.area,
      city: addr.city,
      state: addr.state,
      pinCode: addr.pinCode,
      country: addr.country || 'India',
      isDefault: addr.isDefault,
    });
    setFieldErrors({});
    setActionError(null);
    setActionSuccess(null);
  }

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (!form.fullName.trim()) errors.fullName = 'Full name is required.';
    const phoneErr = validatePhoneNumber(form.phone);
    if (phoneErr) errors.phone = phoneErr;
    if (!form.houseFlat.trim()) errors.houseFlat = 'House / flat number is required.';
    if (!form.street.trim()) errors.street = 'Street is required.';
    if (!form.area.trim()) errors.area = 'Area / locality is required.';
    if (!form.city.trim()) errors.city = 'City is required.';
    if (!form.state.trim()) errors.state = 'State is required.';
    if (form.country.trim().toLowerCase() === 'india') {
      const pinErr = validatePinCode(form.pinCode);
      if (pinErr) errors.pinCode = pinErr;
    } else if (!form.pinCode.trim()) {
      errors.pinCode = 'Postal / PIN code is required.';
    }
    if (!form.country.trim()) errors.country = 'Country is required.';

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError(null);
    setActionSuccess(null);
    if (!validate()) return;

    setIsSaving(true);
    try {
      if (editingId === 'new') {
        await customerService.createAddress(userId, form);
        setActionSuccess('Delivery address saved.');
      } else if (editingId) {
        await customerService.updateAddress(userId, editingId, form);
        setActionSuccess('Delivery address updated.');
      }
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      setActionError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSetDefault(addressId: string) {
    setActionError(null);
    setActionSuccess(null);
    try {
      await customerService.setDefaultAddress(userId, addressId);
      setActionSuccess('Default delivery address updated.');
      await onRefresh();
    } catch (err) {
      setActionError(mapAuthErrorToFriendlyMessage(err));
    }
  }

  async function handleDelete(addressId: string) {
    setActionError(null);
    setActionSuccess(null);
    try {
      await customerService.deleteAddress(userId, addressId);
      setActionSuccess('Address removed.');
      if (editingId === addressId) setEditingId(null);
      await onRefresh();
    } catch (err) {
      setActionError(mapAuthErrorToFriendlyMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-border pb-4">
        <div>
          <h2 className="font-serif text-3xl text-forest">Saved Addresses</h2>
          <p className="mt-1 font-sans text-xs text-stone-muted">
            Manage delivery addresses across India for upcoming direct OriginArc checkout.
          </p>
        </div>
        {editingId === null && (
          <Button type="button" variant="primary" size="sm" onClick={openNewForm}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Address
          </Button>
        )}
      </div>

      {actionError && (
        <AlertBanner tone="error" title="Address Notice" description={actionError} />
      )}
      {actionSuccess && (
        <AlertBanner tone="success" title="Saved" description={actionSuccess} />
      )}

      {editingId !== null && (
        <form
          noValidate
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-5 border border-stone-border bg-surface p-6"
        >
          <div className="flex items-center justify-between border-b border-stone-border pb-3">
            <h3 className="font-serif text-2xl text-forest">
              {editingId === 'new' ? 'Add New Address' : 'Edit Address'}
            </h3>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="font-sans text-xs uppercase tracking-wideLabel text-stone-muted hover:text-forest"
            >
              Cancel
            </button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="Full Name"
              name="addr-name"
              autoComplete="name"
              required
              value={form.fullName}
              onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
              error={fieldErrors.fullName}
            />
            <FormField
              label="Phone Number"
              name="addr-phone"
              type="tel"
              autoComplete="tel"
              required
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              error={fieldErrors.phone}
              placeholder="+91 98765 43210"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="House / Flat Number"
              name="addr-line1"
              autoComplete="address-line1"
              required
              value={form.houseFlat}
              onChange={(e) => setForm((f) => ({ ...f, houseFlat: e.target.value }))}
              error={fieldErrors.houseFlat}
            />
            <FormField
              label="Street"
              name="addr-line2"
              autoComplete="address-line2"
              required
              value={form.street}
              onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))}
              error={fieldErrors.street}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="Area / Locality"
              name="addr-line3"
              autoComplete="address-line3"
              required
              value={form.area}
              onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))}
              error={fieldErrors.area}
            />
            <FormField
              label="City"
              name="addr-city"
              autoComplete="address-level2"
              required
              value={form.city}
              onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              error={fieldErrors.city}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <FormField
              label="State"
              name="addr-state"
              autoComplete="address-level1"
              required
              value={form.state}
              onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
              error={fieldErrors.state}
            />
            <FormField
              label="PIN Code"
              name="addr-pin"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={6}
              required
              value={form.pinCode}
              onChange={(e) => setForm((f) => ({ ...f, pinCode: e.target.value }))}
              error={fieldErrors.pinCode}
              placeholder="400001"
            />
            <FormField
              label="Country"
              name="addr-country"
              autoComplete="country-name"
              required
              value={form.country}
              onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
              error={fieldErrors.country}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-forest">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
              className="h-4 w-4 accent-forest"
            />
            <span>Mark as default delivery address</span>
          </label>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" variant="primary" disabled={isSaving}>
              {isSaving ? 'Saving Address...' : 'Save Address'}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setEditingId(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {isLoading ? (
        <p className="font-sans text-sm text-stone-muted">Loading saved addresses...</p>
      ) : addresses.length === 0 && editingId === null ? (
        <EmptyState
          eyebrow="Address Book"
          title="No saved delivery addresses yet"
          description="Add your Indian delivery address so future checkouts are quick and seamless."
          action={
            <Button type="button" variant="primary" onClick={openNewForm}>
              Add First Address
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {addresses.map((addr) => (
            <article
              key={addr.id}
              className="flex flex-col justify-between border border-stone-border bg-surface p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-serif text-xl text-forest">{addr.fullName}</p>
                  {addr.isDefault && <Badge tone="terracotta">Default</Badge>}
                </div>
                <p className="mt-2 font-sans text-sm leading-relaxed text-stone-muted">
                  {addr.houseFlat}, {addr.street}
                  <br />
                  {addr.area}, {addr.city}
                  <br />
                  {addr.state} — {addr.pinCode}
                  <br />
                  {addr.country}
                </p>
                <p className="mt-2 font-sans text-xs text-forest">Phone: {addr.phone}</p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-stone-border pt-3">
                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() => void handleSetDefault(addr.id)}
                    className="inline-flex items-center gap-1 font-sans text-xs font-medium text-forest hover:text-terracotta"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Set Default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEditForm(addr)}
                  className="inline-flex items-center gap-1 font-sans text-xs font-medium text-stone-muted hover:text-forest"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(addr.id)}
                  className="inline-flex items-center gap-1 font-sans text-xs font-medium text-stone-muted hover:text-status-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
