import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { ArrowDown, ArrowUp, ExternalLink, ImagePlus, Save } from 'lucide-react';
import { Badge, Button, ButtonLink, SectionHeading } from '@/components/common';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { ROUTES } from '@/constants';
import { useAuth, useDocumentTitle } from '@/hooks';
import { adminService, isSupabaseConfigured } from '@/services';
import type { HomepageSectionRecord } from '@/types';
import { mapAuthErrorToFriendlyMessage } from '@/utils';

export function AdminHomepagePage() {
  useDocumentTitle('Homepage Management');
  const { user } = useAuth();
  const configured = isSupabaseConfigured();

  const [sections, setSections] = useState<HomepageSectionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(configured);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadSections = useCallback(async () => {
    if (!configured) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.listHomepageSections();
      setSections(data);
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [configured]);

  useEffect(() => {
    void loadSections();
  }, [loadSections]);

  function updateSectionField(
    id: string,
    updater: (prev: HomepageSectionRecord) => HomepageSectionRecord,
  ) {
    setSections((prev) => prev.map((sec) => (sec.id === id ? updater(sec) : sec)));
  }

  async function handlePublishSection(section: HomepageSectionRecord) {
    if (!user?.id) return;
    setSavingId(section.id);
    setError(null);
    setNotice(null);
    try {
      await adminService.saveHomepageSection(section, user.id);
      setNotice(`Section "${section.title}" published to storefront CMS and logged.`);
      await loadSections();
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setSavingId(null);
    }
  }

  async function handleSectionImageUpload(
    section: HomepageSectionRecord,
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    if (!file || !user?.id) return;
    setUploadingKey(section.id);
    setError(null);
    try {
      const publicUrl = await adminService.uploadCmsImage(user.id, file);
      updateSectionField(section.id, (sec) => ({
        ...sec,
        content: {
          ...sec.content,
          imageUrl: publicUrl,
        },
      }));
      setNotice(`Image uploaded for "${section.title}". Click Publish Section to save live.`);
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setUploadingKey(null);
      event.target.value = '';
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-stone-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Storefront CMS"
          title="Homepage Management"
          description="Edit editorial headlines, Hero CTAs, images, ordering, and visibility for OriginArc homepage sections without altering the core editorial design system."
        />
        <ButtonLink to={ROUTES.public.home} variant="secondary">
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          Preview Public Homepage
        </ButtonLink>
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local and run migration 0005 to edit and publish live homepage sections."
        />
      )}

      {notice && <AlertBanner tone="success" title="CMS Updated" description={notice} />}
      {error && <AlertBanner tone="warning" title="CMS Notice" description={error} />}

      {isLoading ? (
        <div className="border border-stone-border bg-surface p-10 text-center text-sm text-stone-muted">
          Loading homepage sections...
        </div>
      ) : sections.length === 0 ? (
        <EmptyState
          eyebrow="Homepage Sections"
          title="No homepage CMS sections seeded yet"
          description="Run migration 0005 to initialize OriginArc's 8 editable homepage section configurations."
        />
      ) : (
        <div className="space-y-5">
          {sections.map((section) => {
            const content = section.content as Record<string, string | undefined>;
            return (
              <section
                key={section.id}
                className="space-y-4 border border-stone-border bg-surface p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-border pb-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-xs text-stone-subtle">
                      #{section.sortOrder} · {section.sectionKey}
                    </span>
                    <h2 className="font-serif text-2xl text-forest">{section.title}</h2>
                    <Badge tone={section.isEnabled ? 'forest' : 'sand'}>
                      {section.isEnabled ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Move ${section.title} earlier`}
                      onClick={() =>
                        updateSectionField(section.id, (s) => ({
                          ...s,
                          sortOrder: Math.max(1, s.sortOrder - 1),
                        }))
                      }
                      className="border border-stone-border p-2 hover:border-forest"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${section.title} later`}
                      onClick={() =>
                        updateSectionField(section.id, (s) => ({
                          ...s,
                          sortOrder: s.sortOrder + 1,
                        }))
                      }
                      className="border border-stone-border p-2 hover:border-forest"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <label className="flex cursor-pointer items-center gap-2 border border-stone-border px-3 py-1.5 text-xs text-forest">
                      <input
                        type="checkbox"
                        checked={section.isEnabled}
                        onChange={(e) =>
                          updateSectionField(section.id, (s) => ({
                            ...s,
                            isEnabled: e.target.checked,
                          }))
                        }
                        className="accent-forest"
                      />
                      <span>Visible on Homepage</span>
                    </label>

                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={savingId === section.id}
                      onClick={() => void handlePublishSection(section)}
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {savingId === section.id ? 'Publishing...' : 'Publish Section'}
                      </span>
                    </Button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block font-sans text-[0.6875rem] font-semibold uppercase tracking-wideLabel text-stone-muted">
                      Eyebrow Label
                    </label>
                    <input
                      type="text"
                      value={content.eyebrow ?? ''}
                      onChange={(e) =>
                        updateSectionField(section.id, (s) => ({
                          ...s,
                          content: { ...s.content, eyebrow: e.target.value },
                        }))
                      }
                      className="mt-1 min-h-[2.4rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
                    />
                  </div>
                  <div>
                    <label className="block font-sans text-[0.6875rem] font-semibold uppercase tracking-wideLabel text-stone-muted">
                      Section Headline / Title
                    </label>
                    <input
                      type="text"
                      value={content.headline ?? content.heading ?? ''}
                      onChange={(e) =>
                        updateSectionField(section.id, (s) => ({
                          ...s,
                          content: {
                            ...s.content,
                            ...(s.sectionKey === 'hero'
                              ? { headline: e.target.value }
                              : { heading: e.target.value }),
                          },
                        }))
                      }
                      className="mt-1 min-h-[2.4rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-sans text-[0.6875rem] font-semibold uppercase tracking-wideLabel text-stone-muted">
                    Supporting Description / Subheading
                  </label>
                  <textarea
                    rows={2}
                    value={content.subheading ?? content.description ?? ''}
                    onChange={(e) =>
                      updateSectionField(section.id, (s) => ({
                        ...s,
                        content: {
                          ...s.content,
                          ...(s.sectionKey === 'hero' || s.sectionKey === 'newsletter'
                            ? { subheading: e.target.value }
                            : { description: e.target.value }),
                        },
                      }))
                    }
                    className="mt-1 w-full border border-stone-border bg-alabaster p-3 text-sm text-forest"
                  />
                </div>

                {section.sectionKey === 'hero' && (
                  <div className="grid gap-4 border-t border-stone-border pt-4 sm:grid-cols-2 lg:grid-cols-5">
                    <div>
                      <label className="block text-[0.65rem] font-semibold uppercase text-stone-muted">
                        Primary CTA Label
                      </label>
                      <input
                        type="text"
                        value={content.primaryCtaLabel ?? ''}
                        onChange={(e) =>
                          updateSectionField(section.id, (s) => ({
                            ...s,
                            content: { ...s.content, primaryCtaLabel: e.target.value },
                          }))
                        }
                        className="mt-1 min-h-[2.3rem] w-full border border-stone-border bg-alabaster px-2.5 text-xs text-forest"
                      />
                    </div>
                    <div>
                      <label className="block text-[0.65rem] font-semibold uppercase text-stone-muted">
                        Primary CTA Link
                      </label>
                      <input
                        type="text"
                        value={content.primaryCtaTo ?? ''}
                        onChange={(e) =>
                          updateSectionField(section.id, (s) => ({
                            ...s,
                            content: { ...s.content, primaryCtaTo: e.target.value },
                          }))
                        }
                        className="mt-1 min-h-[2.3rem] w-full border border-stone-border bg-alabaster px-2.5 text-xs text-forest"
                      />
                    </div>
                    <div>
                      <label className="block text-[0.65rem] font-semibold uppercase text-stone-muted">
                        Secondary CTA Label
                      </label>
                      <input
                        type="text"
                        value={content.secondaryCtaLabel ?? ''}
                        onChange={(e) =>
                          updateSectionField(section.id, (s) => ({
                            ...s,
                            content: { ...s.content, secondaryCtaLabel: e.target.value },
                          }))
                        }
                        className="mt-1 min-h-[2.3rem] w-full border border-stone-border bg-alabaster px-2.5 text-xs text-forest"
                      />
                    </div>
                    <div>
                      <label className="block text-[0.65rem] font-semibold uppercase text-stone-muted">
                        Secondary CTA Link
                      </label>
                      <input
                        type="text"
                        value={content.secondaryCtaTo ?? ''}
                        onChange={(e) =>
                          updateSectionField(section.id, (s) => ({
                            ...s,
                            content: { ...s.content, secondaryCtaTo: e.target.value },
                          }))
                        }
                        className="mt-1 min-h-[2.3rem] w-full border border-stone-border bg-alabaster px-2.5 text-xs text-forest"
                      />
                    </div>
                    <div className="flex flex-col justify-end">
                      <label className="inline-flex min-h-[2.3rem] cursor-pointer items-center justify-center gap-2 border border-stone-border bg-alabaster px-3 text-xs font-medium text-forest hover:border-forest">
                        <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {uploadingKey === section.id ? 'Uploading...' : 'Upload Hero Photo'}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => void handleSectionImageUpload(section, e)}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
