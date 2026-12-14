import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Archive, Eye, EyeOff, Pencil, Search } from 'lucide-react';
import {
  Button,
  EditorialImage,
  ProductStatusBadge,
  SectionHeading,
  StockStatusBadge,
} from '@/components/common';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { FormField } from '@/components/forms';
import { ModalDialog } from '@/components/modals';
import { PRODUCT_CATEGORIES } from '@/data/catalog';
import { useDocumentTitle } from '@/hooks';
import { adminService, isSupabaseConfigured, productService } from '@/services';
import {
  PRODUCT_WORKFLOW_STATUSES,
  type BrandProductRecord,
  type GenderCategory,
  type ProductWorkflowStatus,
} from '@/types';
import { formatCurrencyInr, mapAuthErrorToFriendlyMessage } from '@/utils';

type SortMode = 'newest' | 'oldest' | 'price-asc' | 'price-desc';

export function AdminAllProductsPage() {
  useDocumentTitle('All Products');
  const configured = isSupabaseConfigured();
  const [searchParams] = useSearchParams();
  const initialBrandId = searchParams.get('brand') ?? 'all';

  const [products, setProducts] = useState<BrandProductRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProductWorkflowStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [brandFilter, setBrandFilter] = useState<string>(initialBrandId);
  const [sortBy, setSortBy] = useState<SortMode>('newest');

  const [isLoading, setIsLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [viewProduct, setViewProduct] = useState<BrandProductRecord | null>(null);
  const [editProduct, setEditProduct] = useState<BrandProductRecord | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    productCategory: '',
    genderCategory: 'Women' as GenderCategory,
    sellingPriceInr: '',
    shortDescription: '',
  });
  const [actingId, setActingId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!configured) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const list = await productService.listProductsForAdmin({ status: 'All' });
      setProducts(list);
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [configured]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const distinctBrands = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      map.set(p.brandId, p.brandName ?? 'Partner Brand');
    }
    return Array.from(map.entries());
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = products.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && p.productCategory !== categoryFilter) return false;
      if (brandFilter !== 'all' && p.brandId !== brandFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.sku} ${p.brandName ?? ''} ${p.productCategory}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'newest') {
      sorted.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    } else if (sortBy === 'oldest') {
      sorted.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    } else if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.sellingPriceInr - b.sellingPriceInr);
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.sellingPriceInr - a.sellingPriceInr);
    }
    return sorted;
  }, [brandFilter, categoryFilter, products, searchTerm, sortBy, statusFilter]);

  function openEditModal(product: BrandProductRecord) {
    setEditProduct(product);
    setEditForm({
      name: product.name,
      productCategory: product.productCategory,
      genderCategory: product.genderCategory,
      sellingPriceInr: String(product.sellingPriceInr),
      shortDescription: product.shortDescription,
    });
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editProduct) return;
    setActingId(editProduct.id);
    setError(null);
    try {
      await adminService.adminUpdateProduct(editProduct.id, {
        name: editForm.name,
        productCategory: editForm.productCategory,
        genderCategory: editForm.genderCategory,
        sellingPriceInr: Number(editForm.sellingPriceInr),
        shortDescription: editForm.shortDescription,
      });
      setNotice(`Product "${editForm.name}" updated and recorded in audit logs.`);
      setEditProduct(null);
      await loadAll();
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setActingId(null);
    }
  }

  async function handleStatusAction(
    product: BrandProductRecord,
    action: 'unpublish' | 'archive',
  ) {
    setActingId(product.id);
    setError(null);
    try {
      await adminService.adminSetProductStatus(product.id, action);
      setNotice(
        action === 'archive'
          ? `"${product.name}" has been archived and removed from active storefront listings.`
          : `"${product.name}" has been unpublished to Draft.`,
      );
      await loadAll();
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
          eyebrow="Full Catalog Control"
          title="All Marketplace Products"
          description="Search, filter, sort, edit, unpublish, or archive products across every partner brand. Every modification is recorded in audit logs."
        />
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to manage all marketplace products."
        />
      )}

      {notice && <AlertBanner tone="success" title="Catalog Updated" description={notice} />}
      {error && <AlertBanner tone="warning" title="Notice" description={error} />}

      {/* Search, Filters & Sort */}
      <div className="grid gap-4 border border-stone-border bg-surface p-5 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <label htmlFor="admin-all-prod-search" className="sr-only">
            Search products
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-muted"
            aria-hidden="true"
          />
          <input
            id="admin-all-prod-search"
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Product, brand, or SKU..."
            className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster pl-9 pr-3 text-xs text-forest"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="min-h-[2.5rem] border border-stone-border bg-alabaster px-3 text-xs text-forest"
        >
          <option value="all">All Categories</option>
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by brand"
          value={brandFilter}
          onChange={(e) => setBrandFilter(e.target.value)}
          className="min-h-[2.5rem] border border-stone-border bg-alabaster px-3 text-xs text-forest"
        >
          <option value="all">All Brands</option>
          {distinctBrands.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ProductWorkflowStatus | 'all')}
          className="min-h-[2.5rem] border border-stone-border bg-alabaster px-3 text-xs text-forest"
        >
          <option value="all">All Statuses</option>
          {PRODUCT_WORKFLOW_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort products"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortMode)}
          className="min-h-[2.5rem] border border-stone-border bg-alabaster px-3 text-xs text-forest"
        >
          <option value="newest">Date: Newest</option>
          <option value="oldest">Date: Oldest</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
        </select>
      </div>

      {isLoading ? (
        <div className="border border-stone-border bg-surface p-10 text-center font-sans text-sm text-stone-muted">
          Loading products...
        </div>
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          eyebrow="All Products"
          title="No marketplace products match your criteria"
          description="Products created by approved partner brands appear here."
        />
      ) : (
        <div className="overflow-x-auto border border-stone-border bg-surface">
          <table className="w-full min-w-[60rem] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-stone-border bg-sand/40 font-semibold uppercase tracking-editorial text-forest">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Brand</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Owner Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/70">
              {filteredProducts.map((product) => (
                <tr key={product.id} className="hover:bg-alabaster/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-10 shrink-0 overflow-hidden border border-stone-border bg-sand/40">
                        <EditorialImage
                          src={product.images[0]?.publicUrl ?? ''}
                          alt={product.name}
                          fallbackLabel={product.brandName ?? 'OA'}
                        />
                      </div>
                      <div className="min-w-0 max-w-[14rem]">
                        <p className="truncate font-serif text-base text-forest">{product.name}</p>
                        <span className="font-mono text-[0.65rem] text-stone-subtle">
                          {product.sku}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-forest">
                    {product.brandName ?? 'Partner Brand'}
                  </td>
                  <td className="px-4 py-3 text-stone-muted">
                    {product.genderCategory} · {product.productCategory}
                  </td>
                  <td className="px-4 py-3 font-medium tabular-nums text-forest">
                    {formatCurrencyInr(product.sellingPriceInr)}
                  </td>
                  <td className="px-4 py-3">
                    <StockStatusBadge status={product.stockStatus} />
                  </td>
                  <td className="px-4 py-3">
                    <ProductStatusBadge status={product.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setViewProduct(product)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => openEditModal(product)}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      {product.status === 'Published' && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={actingId === product.id}
                          onClick={() => void handleStatusAction(product, 'unpublish')}
                        >
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Unpublish</span>
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={actingId === product.id}
                        onClick={() => void handleStatusAction(product, 'archive')}
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* View Modal */}
      <ModalDialog
        isOpen={Boolean(viewProduct)}
        onClose={() => setViewProduct(null)}
        title={viewProduct?.name ?? 'Product'}
        subtitle={viewProduct ? `${viewProduct.brandName ?? ''} · ${viewProduct.sku}` : undefined}
      >
        {viewProduct && (
          <div className="space-y-4 text-xs">
            <p className="text-sm font-medium text-forest">
              {formatCurrencyInr(viewProduct.sellingPriceInr)} · {viewProduct.genderCategory} /{' '}
              {viewProduct.productCategory}
            </p>
            <p className="text-stone-muted">{viewProduct.shortDescription}</p>
            {viewProduct.detailedDescription && (
              <p className="text-stone-muted">{viewProduct.detailedDescription}</p>
            )}
            <p>
              <strong>Material:</strong> {viewProduct.materialComposition || '—'}
            </p>
            <p>
              <strong>Sustainability:</strong> {viewProduct.sustainableMaterials || '—'}
            </p>
          </div>
        )}
      </ModalDialog>

      {/* Edit Modal */}
      <ModalDialog
        isOpen={Boolean(editProduct)}
        onClose={() => setEditProduct(null)}
        title={`Edit Product: ${editProduct?.name ?? ''}`}
        subtitle="Admin updates are written directly to admin_audit_logs"
      >
        <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-4">
          <FormField id="ep-name" label="Product Name" required>
            <input
              id="ep-name"
              type="text"
              required
              value={editForm.name}
              onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
              className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="ep-cat" label="Category">
              <select
                id="ep-cat"
                value={editForm.productCategory}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, productCategory: e.target.value }))
                }
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              >
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="ep-gender" label="Gender">
              <select
                id="ep-gender"
                value={editForm.genderCategory}
                onChange={(e) =>
                  setEditForm((p) => ({
                    ...p,
                    genderCategory: e.target.value as GenderCategory,
                  }))
                }
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              >
                <option value="Women">Women</option>
                <option value="Men">Men</option>
                <option value="Unisex">Unisex</option>
              </select>
            </FormField>
            <FormField id="ep-price" label="Price (INR ₹)" required>
              <input
                id="ep-price"
                type="number"
                min="1"
                required
                value={editForm.sellingPriceInr}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, sellingPriceInr: e.target.value }))
                }
                className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
              />
            </FormField>
          </div>
          <FormField id="ep-short" label="Short Description">
            <input
              id="ep-short"
              type="text"
              value={editForm.shortDescription}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, shortDescription: e.target.value }))
              }
              className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster px-3 text-sm text-forest"
            />
          </FormField>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditProduct(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={actingId === editProduct?.id}>
              Save Admin Edits
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
