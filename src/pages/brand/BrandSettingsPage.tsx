import { useEffect, useState, type FormEvent } from 'react';
import { Badge, Button, SectionHeading } from '@/components/common';
import { AlertBanner } from '@/components/feedback';
import { FormField } from '@/components/forms';
import { useAuth, useDocumentTitle } from '@/hooks';
import { brandProfileService, isSupabaseConfigured } from '@/services';
import { mapAuthErrorToFriendlyMessage } from '@/utils';

export function BrandSettingsPage() {
  useDocumentTitle('Brand Settings');
  const { user, profile } = useAuth();
  const configured = isSupabaseConfigured();

  const [brandId, setBrandId] = useState<string | null>(null);
  const [dispatchTime, setDispatchTime] = useState('');
  const [packagingDetails, setPackagingDetails] = useState('');
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!configured || !user?.id) {
      setIsLoading(false);
      return;
    }

    void brandProfileService
      .getOwnedFullBrandProfile(user.id)
      .then((b) => {
        if (b) {
          setBrandId(b.id);
          setDispatchTime(b.defaultDispatchTime ?? '');
          setPackagingDetails(b.defaultPackagingDetails ?? '');
          setEmailNotifications(b.notificationEmailEnabled);
        }
      })
      .catch((err) => setError(mapAuthErrorToFriendlyMessage(err)))
      .finally(() => setIsLoading(false));
  }, [configured, user?.id]);

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (!brandId || !configured) return;

    setIsSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await brandProfileService.updateBrandStudioSettings({
        brandId,
        defaultDispatchTime: dispatchTime,
        defaultPackagingDetails: packagingDetails,
        notificationEmailEnabled: emailNotifications,
      });
      setSuccessMsg('Studio fulfillment and notification preferences saved.');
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
          eyebrow="Studio Preferences"
          title="Brand Settings"
          description="Manage default dispatch preparation time, plastic-free packaging notes, and studio alerts."
        />
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to save brand settings."
        />
      )}

      {successMsg && <AlertBanner tone="success" title="Settings Saved" description={successMsg} />}
      {error && <AlertBanner tone="warning" title="Settings Notice" description={error} />}

      <div className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={(e) => void handleSaveSettings(e)}
          className="space-y-5 border border-stone-border bg-surface p-6 lg:col-span-8"
        >
          <FormField
            id="bs-dispatch"
            label="Default Dispatch Preparation Time"
            hint="Used as a guide across new product submissions"
          >
            <input
              id="bs-dispatch"
              type="text"
              disabled={isLoading}
              value={dispatchTime}
              onChange={(e) => setDispatchTime(e.target.value)}
              placeholder="e.g., 2–4 business days"
              className="min-h-[2.75rem] w-full border border-stone-border bg-alabaster px-3.5 py-2 font-sans text-sm text-forest"
            />
          </FormField>

          <FormField id="bs-packaging" label="Default Packaging Details">
            <textarea
              id="bs-packaging"
              rows={3}
              disabled={isLoading}
              value={packagingDetails}
              onChange={(e) => setPackagingDetails(e.target.value)}
              placeholder="Plastic-free cotton wraps and unbleached paperboard..."
              className="w-full border border-stone-border bg-alabaster px-3.5 py-2.5 font-sans text-sm text-forest"
            />
          </FormField>

          <label className="flex cursor-pointer items-center gap-3 pt-1 font-sans text-sm text-forest">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="h-4 w-4 accent-forest"
            />
            <span>Receive product approval and order notifications via studio email</span>
          </label>

          <div className="flex justify-end border-t border-stone-border pt-4">
            <Button type="submit" variant="primary" disabled={isSaving || !configured || !brandId}>
              {isSaving ? 'Saving...' : 'Save Studio Preferences'}
            </Button>
          </div>
        </form>

        <aside className="space-y-4 lg:col-span-4">
          <div className="border border-stone-border bg-surface p-5">
            <h2 className="font-serif text-xl text-forest">Account &amp; Role</h2>
            <dl className="mt-4 space-y-3 text-xs">
              <div>
                <dt className="uppercase tracking-wideLabel text-stone-muted">Partner Email</dt>
                <dd className="mt-0.5 font-medium text-forest">{profile?.email ?? '—'}</dd>
              </div>
              <div>
                <dt className="uppercase tracking-wideLabel text-stone-muted">Workspace Role</dt>
                <dd className="mt-1">
                  <Badge tone="forest">Approved Brand Partner</Badge>
                </dd>
              </div>
              <div>
                <dt className="uppercase tracking-wideLabel text-stone-muted">Storefront Currency</dt>
                <dd className="mt-0.5 font-medium text-forest">INR (₹) · en-IN</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
