import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Archive, ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Badge, Button, SectionHeading } from '@/components/common';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { FormField } from '@/components/forms';
import { ModalDialog } from '@/components/modals';
import { useDocumentTitle } from '@/hooks';
import { adminService, isSupabaseConfigured } from '@/services';
import type { MarketplaceCategoryKind, MarketplaceCategoryRecord } from '@/types';
import { mapAuthErrorToFriendlyMessage } from '@/utils';

export function AdminCategoriesPage() {
  useDocumentTitle('Category Management');
  const configured = isSupabaseConfigured();

  const [categories, setCategories] = useState<MarketplaceCategoryRecord[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [isLoading, setIsLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<MarketplaceCategoryRecord | null>(null);
  const [formState, setFormState] = useState({
    name: '',
    slug: '',
    kind: 'product_type' as MarketplaceCategoryKind,
    description: '',
    isVisible: true,
    sortOrder: '140',
  });
  const [isSaving, setIsSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    if (!configured) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const list = await adminService.listCategories(true);
      setCategories(list);
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [configured]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  function openNewModal() {
    setEditingCategory(null);
    setFormState({
      name: '',
      slug: '',
      kind: 'product_type',
      description: '',
      isVisible: true,
      sortOrder: String((categories.length + 1) * 10),
    });
    setIsModalOpen(true);
  }

  function openEditModal(cat: MarketplaceCategoryRecord) {
    setEditingCategory(cat);
    setFormState({
      name: cat.name,
      slug: cat.slug,
      kind: cat.kind,
      description: cat.description ?? '',
      isVisible: cat.isVisible,
      sortOrder: String(cat.sortOrder),
    });
    setIsModalOpen(true);
  }

  async function handleSaveCategory(e: FormEvent) {
    e.preventDefault();
    if (!formState.name.trim()) return;
    setIsSaving(true);
    setError(null);
    try {
      await adminService.saveCategory({
        id: editingCategory?.id,
        name: formState.name,
        slug:
          formState.slug.trim() ||
          formState.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        kind: formState.kind,
        description: formState.description,
        isVisible: formState.isVisible,
        sortOrder: Number(formState.sortOrder) || 0,
      });
      setNotice(`Category "${formState.name.trim()}" saved and synced to taxonomy.`);
      setIsModalOpen(false);
      await loadCategories();
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleVisibility(cat: MarketplaceCategoryRecord) {
    setError(null);
    try {
      await adminService.saveCategory({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        kind: cat.kind,
        description: cat.description ?? '',
        isVisible: !cat.isVisible,
        sortOrder: cat.sortOrder,
      });
      await loadCategories();
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    }
  }

  async function handleAdjustOrder(cat: MarketplaceCategoryRecord, delta: number) {
    setError(null);
    try {
      await adminService.saveCategory({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        kind: cat.kind,
        description: cat.description ?? '',
        isVisible: cat.isVisible,
        sortOrder: Math.max(0, cat.sortOrder + delta),
      });
      await loadCategories();
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    }
  }

  async function handleArchive(cat: MarketplaceCategoryRecord) {
    setError(null);
    try {
      await adminService.archiveOrRestoreCategory(cat.id, cat.name, !cat.archivedAt);
      setNotice(
        cat.archivedAt ? `Category "${cat.name}" restored.` : `Category "${cat.name}" archived.`,
      );
      await loadCategories();
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    }
  }

  async function handleDelete(cat: MarketplaceCategoryRecord) {
    setError(null);
    try {
      await adminService.deleteCategory(cat.id, cat.name);
      setNotice(`Category "${cat.name}" permanently deleted.`);
      await loadCategories();
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    }
  }

  const visibleList = categories.filter((c) => (showArchived ? true : !c.archivedAt));

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-stone-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Marketplace Taxonomy"
          title="Category Management"
          description="Control Gender (Women, Men, Unisex) and Product Type categories shown across the customer Shop and Brand Partner Product forms."
        />
        <Button type="button" variant="primary" onClick={openNewModal} disabled={!configured}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Category
        </Button>
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local and run migration 0005 to manage marketplace categories."
        />
      )}

      {notice && <AlertBanner tone="success" title="Taxonomy Saved" description={notice} />}
      {error && <AlertBanner tone="warning" title="Category Notice" description={error} />}

      <div className="flex items-center justify-between border border-stone-border bg-surface px-5 py-3 text-xs">
        <span className="text-stone-muted">
          Showing {visibleList.length} categories ({categories.filter((c) => c.archivedAt).length}{' '}
          archived)
        </span>
        <label className="flex cursor-pointer items-center gap-2 text-forest">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="accent-forest"
          />
          <span>Show Archived</span>
        </label>
      </div>

      {isLoading ? (
        <div className="border border-stone-border bg-surface p-10 text-center text-sm text-stone-muted">
          Loading categories...
        </div>
      ) : visibleList.length === 0 ? (
        <EmptyState
          eyebrow="Categories"
          title="No categories found in database"
          description="Apply migration 0005 to seed the initial Gender and Product Type taxonomy."
        />
      ) : (
        <div className="overflow-x-auto border border-stone-border bg-surface">
          <table className="w-full min-w-[50rem] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-stone-border bg-sand/40 font-semibold uppercase tracking-editorial text-forest">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Name &amp; Slug</th>
                <th className="px-4 py-3">Group</th>
                <th className="px-4 py-3">Visibility</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/70">
              {visibleList.map((cat) => (
                <tr key={cat.id} className="hover:bg-alabaster/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <span className="w-8 font-mono text-forest">{cat.sortOrder}</span>
                      <button
                        type="button"
                        aria-label={`Move ${cat.name} up`}
                        onClick={() => void handleAdjustOrder(cat, -5)}
                        className="border border-stone-border p-1 hover:border-forest"
                      >
                        <ArrowUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${cat.name} down`}
                        onClick={() => void handleAdjustOrder(cat, 5)}
                        className="border border-stone-border p-1 hover:border-forest"
                      >
                        <ArrowDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-serif text-base font-medium text-forest">{cat.name}</p>
                    <p className="font-mono text-[0.68rem] text-stone-subtle">/{cat.slug}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={cat.kind === 'gender' ? 'sand' : 'neutral'}>
                      {cat.kind === 'gender' ? 'Gender' : 'Product Type'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {cat.archivedAt ? (
                      <Badge tone="warning">Archived</Badge>
                    ) : (
                      <Badge tone={cat.isVisible ? 'forest' : 'sand'}>
                        {cat.isVisible ? 'Visible' : 'Hidden'}
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleToggleVisibility(cat)}
                      >
                        {cat.isVisible ? (
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => openEditModal(cat)}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleArchive(cat)}
                      >
                        {cat.archivedAt ? (
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        aria-label={`Delete ${cat.name}`}
                        onClick={() => void handleDelete(cat)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-status-danger" aria-hidden="true" />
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
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCategory ? `Edit Category: ${editingCategory.name}` : 'Add Category'}
        subtitle="Visible categories automatically sync with Shop filters and brand forms"
      >
        <form onSubmit={(e) => void handleSaveCategory(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="cat-name" label="Category Name" required>
              <input
                id="cat-name"
                type="text"
                required
                value={formState.name}
                onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              />
            </FormField>
            <FormField id="cat-slug" label="URL Slug">
              <input
                id="cat-slug"
                type="text"
                value={formState.slug}
                onChange={(e) => setFormState((p) => ({ ...p, slug: e.target.value }))}
                placeholder="auto-generated-from-name"
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              />
            </FormField>
            <FormField id="cat-kind" label="Category Group">
              <select
                id="cat-kind"
                value={formState.kind}
                onChange={(e) =>
                  setFormState((p) => ({
                    ...p,
                    kind: e.target.value as MarketplaceCategoryKind,
                  }))
                }
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              >
                <option value="product_type">Product Type</option>
                <option value="gender">Gender</option>
              </select>
            </FormField>
            <FormField id="cat-order" label="Sort Order">
              <input
                id="cat-order"
                type="number"
                min="0"
                value={formState.sortOrder}
                onChange={(e) => setFormState((p) => ({ ...p, sortOrder: e.target.value }))}
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              />
            </FormField>
          </div>
          <FormField id="cat-desc" label="Editorial Description (Optional)">
            <input
              id="cat-desc"
              type="text"
              value={formState.description}
              onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
              className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
            />
          </FormField>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-forest">
            <input
              type="checkbox"
              checked={formState.isVisible}
              onChange={(e) =>
                setFormState((p) => ({ ...p, isVisible: e.target.checked }))
              }
              className="accent-forest"
            />
            <span>Visible on public Storefront filters</span>
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Category'}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
