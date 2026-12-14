import { useEffect, useState, type FormEvent } from 'react';
import { Badge, Button, OriginArcLogo, SectionHeading } from '@/components/common';
import { AlertBanner } from '@/components/feedback';
import { FormField } from '@/components/forms';
import { useAuth, useDocumentTitle } from '@/hooks';
import { adminService, isSupabaseConfigured } from '@/services';
import type { PlatformSettingsRecord } from '@/types';
import { mapAuthErrorToFriendlyMessage } from '@/utils';

const DEFAULT_SETTINGS: PlatformSettingsRecord = {
  id: 1,
  marketplaceName: 'OriginArc',
  contactEmail: 'concierge@originarc.example',
  contactPhone: '+91 00000 00000',
  defaultCurrency: 'INR',
  commissionRatePct: 15,
  requireBrandApproval: true,
  requireProductApproval: true,
  allowGuestBrowse: true,
  orderNotificationsEnabled: true,
  razorpayIntegrated: false,
  updatedAt: '',
};

export function AdminSettingsPage() {
  useDocumentTitle('Platform Settings');
  const { user } = useAuth();
  const configured = isSupabaseConfigured();

  const [settings, setSettings] = useState<PlatformSettingsRecord>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(configured);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    void adminService
      .getPlatformSettings()
      .then((rec) => {
        if (rec) setSettings(rec);
      })
      .catch((err) => setError(mapAuthErrorToFriendlyMessage(err)))
      .finally(() => setIsLoading(false));
  }, [configured]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!user?.id || !configured) return;

    setIsSaving(true);
    setError(null);
    setNotice(null);
    try {
      await adminService.updatePlatformSettings(settings, user.id);
      setNotice('Marketplace settings updated and recorded in admin_audit_logs.');
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-stone-border pb-6">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="System Configuration"
          title="Platform Settings"
          description="Configure marketplace identity, INR defaults, governance approval rules, commission schedule, and notification controls."
        />
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local and run migration 0005 to persist platform settings."
        />
      )}

      {notice && <AlertBanner tone="success" title="Settings Saved" description={notice} />}
      {error && <AlertBanner tone="warning" title="Settings Notice" description={error} />}

      <form
        onSubmit={(e) => void handleSave(e)}
        className="space-y-6 border border-stone-border bg-surface p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-border pb-5">
          <div className="space-y-1">
            <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
              Brand Identity Lockup
            </p>
            <OriginArcLogo size="md" asLink={false} subtitle="Official Storefront Lockup" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="forest">Default Currency: INR (₹)</Badge>
            <Badge tone={settings.razorpayIntegrated ? 'forest' : 'sand'}>
              {settings.razorpayIntegrated ? 'Razorpay Active' : 'Razorpay Awaiting Setup'}
            </Badge>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="ps-name" label="Marketplace Name" required>
            <input
              id="ps-name"
              type="text"
              required
              disabled={isLoading}
              value={settings.marketplaceName}
              onChange={(e) =>
                setSettings((p) => ({ ...p, marketplaceName: e.target.value }))
              }
              className="min-h-[2.75rem] w-full border border-stone-border bg-alabaster px-3.5 text-sm text-forest"
            />
          </FormField>

          <FormField id="ps-currency" label="Marketplace Default Currency" hint="India Marketplace Default">
            <input
              id="ps-currency"
              type="text"
              readOnly
              value="Indian Rupee (INR · ₹ · en-IN)"
              className="min-h-[2.75rem] w-full cursor-not-allowed border border-stone-border bg-sand/40 px-3.5 text-sm text-stone-muted"
            />
          </FormField>

          <FormField id="ps-email" label="Support &amp; Concierge Email" required>
            <input
              id="ps-email"
              type="email"
              required
              disabled={isLoading}
              value={settings.contactEmail}
              onChange={(e) =>
                setSettings((p) => ({ ...p, contactEmail: e.target.value }))
              }
              className="min-h-[2.75rem] w-full border border-stone-border bg-alabaster px-3.5 text-sm text-forest"
            />
          </FormField>

          <FormField id="ps-phone" label="Support Phone">
            <input
              id="ps-phone"
              type="tel"
              disabled={isLoading}
              value={settings.contactPhone}
              onChange={(e) =>
                setSettings((p) => ({ ...p, contactPhone: e.target.value }))
              }
              className="min-h-[2.75rem] w-full border border-stone-border bg-alabaster px-3.5 text-sm text-forest"
            />
          </FormField>

          <FormField
            id="ps-commission"
            label="Platform Commission Rate (%)"
            hint="Only changes when explicitly saved by Owner"
          >
            <input
              id="ps-commission"
              type="number"
              min="0"
              max="100"
              step="0.25"
              disabled={isLoading}
              value={settings.commissionRatePct}
              onChange={(e) =>
                setSettings((p) => ({
                  ...p,
                  commissionRatePct: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                }))
              }
              className="min-h-[2.75rem] w-full border border-stone-border bg-alabaster px-3.5 text-sm text-forest"
            />
          </FormField>
        </div>

        <div className="space-y-3 border-t border-stone-border pt-5 text-sm text-forest">
          <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
            Marketplace Governance &amp; Workflow Controls
          </p>
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={settings.requireBrandApproval}
              onChange={(e) =>
                setSettings((p) => ({ ...p, requireBrandApproval: e.target.checked }))
              }
              className="h-4 w-4 accent-forest"
            />
            <span>Require Owner approval before Brand Partners gain studio access</span>
          </label>
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={settings.requireProductApproval}
              onChange={(e) =>
                setSettings((p) => ({ ...p, requireProductApproval: e.target.checked }))
              }
              className="h-4 w-4 accent-forest"
            />
            <span>Require Owner approval before Brand products appear publicly in Shop</span>
          </label>
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={settings.orderNotificationsEnabled}
              onChange={(e) =>
                setSettings((p) => ({
                  ...p,
                  orderNotificationsEnabled: e.target.checked,
                }))
              }
              className="h-4 w-4 accent-forest"
            />
            <span>Enable administrative email notification rules (awaiting mail provider setup)</span>
          </label>
        </div>

        <div className="flex justify-end border-t border-stone-border pt-4">
          <Button type="submit" variant="primary" disabled={isSaving || !configured}>
            {isSaving ? 'Saving Settings...' : 'Save Marketplace Settings'}
          </Button>
        </div>
      </form>
    </div>
  );
}
