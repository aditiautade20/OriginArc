import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, SectionHeading } from '@/components/common';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { FormField } from '@/components/forms';
import { ModalDialog } from '@/components/modals';
import { useAuth, useDocumentTitle } from '@/hooks';
import { adminService, isSupabaseConfigured } from '@/services';
import type { ImpactRecordItem, ImpactRecordType } from '@/types';
import { mapAuthErrorToFriendlyMessage } from '@/utils';

const IMPACT_TYPES: Array<{ value: ImpactRecordType; label: string }> = [
  { value: 'material', label: 'Verified Material Information' },
  { value: 'certification', label: 'Certification Standard' },
  { value: 'claim', label: 'Sustainability Claim' },
  { value: 'circularity_note', label: 'Circularity Explanation' },
  { value: 'statistic', label: 'Supported Impact Statistic' },
];

export function AdminImpactPage() {
  useDocumentTitle('Impact & Sustainability Management');
  const { user } = useAuth();
  const configured = isSupabaseConfigured();

  const [records, setRecords] = useState<ImpactRecordItem[]>([]);
  const [isLoading, setIsLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ImpactRecordItem | null>(null);
  const [formState, setFormState] = useState({
    recordType: 'material' as ImpactRecordType,
    title: '',
    summary: '',
    sourceName: '',
    sourceUrl: '',
    supportingEvidence: '',
    isPublished: false,
    sortOrder: '10',
  });
  const [isSaving, setIsSaving] = useState(false);

  const loadRecords = useCallback(async () => {
    if (!configured) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const list = await adminService.listImpactRecords(false);
      setRecords(list);
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [configured]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  function openNewModal() {
    setEditingRecord(null);
    setFormState({
      recordType: 'material',
      title: '',
      summary: '',
      sourceName: '',
      sourceUrl: '',
      supportingEvidence: '',
      isPublished: false,
      sortOrder: String((records.length + 1) * 10),
    });
    setIsModalOpen(true);
  }

  function openEditModal(rec: ImpactRecordItem) {
    setEditingRecord(rec);
    setFormState({
      recordType: rec.recordType,
      title: rec.title,
      summary: rec.summary,
      sourceName: rec.sourceName,
      sourceUrl: rec.sourceUrl ?? '',
      supportingEvidence: rec.supportingEvidence,
      isPublished: rec.isPublished,
      sortOrder: String(rec.sortOrder),
    });
    setIsModalOpen(true);
  }

  async function handleSaveRecord(e: FormEvent) {
    e.preventDefault();
    if (!user?.id) return;

    if (!formState.sourceName.trim() || !formState.supportingEvidence.trim()) {
      setError(
        'Every published statistic or sustainability claim requires a reliable source name and supporting evidence.',
      );
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await adminService.saveImpactRecord(
        {
          id: editingRecord?.id,
          recordType: formState.recordType,
          title: formState.title,
          summary: formState.summary,
          sourceName: formState.sourceName,
          sourceUrl: formState.sourceUrl.trim() || null,
          supportingEvidence: formState.supportingEvidence,
          isPublished: formState.isPublished,
          sortOrder: Number(formState.sortOrder) || 0,
        },
        user.id,
      );
      setNotice(`Impact record "${formState.title.trim()}" saved and logged.`);
      setIsModalOpen(false);
      await loadRecords();
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(rec: ImpactRecordItem) {
    setError(null);
    try {
      await adminService.deleteImpactRecord(rec.id, rec.title);
      setNotice(`Removed impact record "${rec.title}".`);
      await loadRecords();
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-stone-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Sustainability Evidence"
          title="Impact &amp; Sustainability Management"
          description="Publish verified material dossiers, recognized certification benchmarks, and evidence-backed statistics. Unverified environmental claims are blocked."
        />
        <Button type="button" variant="primary" onClick={openNewModal} disabled={!configured}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Evidence Record
        </Button>
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to manage impact records."
        />
      )}

      {notice && <AlertBanner tone="success" title="Saved" description={notice} />}
      {error && <AlertBanner tone="warning" title="Verification Check" description={error} />}

      {isLoading ? (
        <div className="border border-stone-border bg-surface p-10 text-center text-sm text-stone-muted">
          Loading impact registry...
        </div>
      ) : records.length === 0 ? (
        <EmptyState
          eyebrow="Impact Registry"
          title="No database impact records created yet"
          description="Add verified materials, certifications, circularity notes, or sourced impact statistics backed by supporting documentation."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {records.map((rec) => (
            <article key={rec.id} className="space-y-3 border border-stone-border bg-surface p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="font-sans text-[0.65rem] font-semibold uppercase tracking-editorial text-terracotta">
                    {IMPACT_TYPES.find((t) => t.value === rec.recordType)?.label ?? rec.recordType}
                  </span>
                  <h2 className="mt-1 font-serif text-2xl text-forest">{rec.title}</h2>
                </div>
                <Badge tone={rec.isPublished ? 'forest' : 'sand'}>
                  {rec.isPublished ? 'Published' : 'Draft'}
                </Badge>
              </div>
              <p className="text-sm leading-relaxed text-stone-muted">{rec.summary}</p>
              <div className="border-t border-stone-border pt-3 text-xs">
                <p className="font-medium text-forest">
                  Source: {rec.sourceName}
                  {rec.sourceUrl && (
                    <a
                      href={rec.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 inline-flex items-center gap-1 text-terracotta hover:underline"
                    >
                      Reference <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </p>
                <p className="mt-1 text-stone-muted">{rec.supportingEvidence}</p>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="secondary" size="sm" onClick={() => openEditModal(rec)}>
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </Button>
                <Button type="button" variant="secondary" size="sm" onClick={() => void handleDelete(rec)}>
                  <Trash2 className="h-3.5 w-3.5 text-status-danger" aria-hidden="true" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ModalDialog
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'Edit Impact Evidence Record' : 'Add Impact Evidence Record'}
        subtitle="Reliable source attribution and supporting evidence are mandatory"
      >
        <form onSubmit={(e) => void handleSaveRecord(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="imp-type" label="Record Type">
              <select
                id="imp-type"
                value={formState.recordType}
                onChange={(e) =>
                  setFormState((p) => ({
                    ...p,
                    recordType: e.target.value as ImpactRecordType,
                  }))
                }
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              >
                {IMPACT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="imp-order" label="Sort Order">
              <input
                id="imp-order"
                type="number"
                value={formState.sortOrder}
                onChange={(e) => setFormState((p) => ({ ...p, sortOrder: e.target.value }))}
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              />
            </FormField>
          </div>
          <FormField id="imp-title" label="Title" required>
            <input
              id="imp-title"
              type="text"
              required
              value={formState.title}
              onChange={(e) => setFormState((p) => ({ ...p, title: e.target.value }))}
              className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
            />
          </FormField>
          <FormField id="imp-summary" label="Editorial Explanation / Summary" required>
            <textarea
              id="imp-summary"
              rows={3}
              required
              value={formState.summary}
              onChange={(e) => setFormState((p) => ({ ...p, summary: e.target.value }))}
              className="w-full border border-stone-border bg-alabaster p-3 text-sm text-forest"
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="imp-source" label="Source / Standard Name" required>
              <input
                id="imp-source"
                type="text"
                required
                value={formState.sourceName}
                onChange={(e) => setFormState((p) => ({ ...p, sourceName: e.target.value }))}
                placeholder="e.g., Cradle to Cradle Products Innovation Institute"
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              />
            </FormField>
            <FormField id="imp-url" label="Source Reference URL (Optional)">
              <input
                id="imp-url"
                type="url"
                value={formState.sourceUrl}
                onChange={(e) => setFormState((p) => ({ ...p, sourceUrl: e.target.value }))}
                placeholder="https://..."
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              />
            </FormField>
          </div>
          <FormField id="imp-evidence" label="Supporting Evidence" required>
            <textarea
              id="imp-evidence"
              rows={2}
              required
              value={formState.supportingEvidence}
              onChange={(e) =>
                setFormState((p) => ({ ...p, supportingEvidence: e.target.value }))
              }
              placeholder="Document reference, audit scope, or methodology note..."
              className="w-full border border-stone-border bg-alabaster p-3 text-sm text-forest"
            />
          </FormField>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-forest">
            <input
              type="checkbox"
              checked={formState.isPublished}
              onChange={(e) =>
                setFormState((p) => ({ ...p, isPublished: e.target.checked }))
              }
              className="accent-forest"
            />
            <span>Publish this evidence record on public Impact &amp; Transparency views</span>
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Impact Record'}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
