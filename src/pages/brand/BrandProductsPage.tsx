import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Pencil, PlusCircle, Search, Trash2 } from 'lucide-react';
import {
  Button,
  ButtonLink,
  EditorialImage,
  ProductRevisionBadge,
  ProductStatusBadge,
  SectionHeading,
  StockStatusBadge,
} from '@/components/common';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { ModalDialog } from '@/components/modals';
import { ROUTES } from '@/constants';
import { useAuth, useDocumentTitle } from '@/hooks';
import { isSupabaseConfigured, productService } from '@/services';
import type { BrandProductRecord, ProductWorkflowStatus } from '@/types';
import { formatCurrencyInr, mapAuthErrorToFriendlyMessage } from '@/utils';

type ProductFilterKey =
  | 'All Products'
  | 'Draft'
  | 'Pending Approval'
  | 'Published'
  | 'Rejected'
  | 'Changes Requested'
  | 'Out of Stock';

const FILTER_OPTIONS: ProductFilterKey[] = [
  'All Products',
  'Draft',
  'Pending Approval',
  'Published',
  'Rejected',
  'Changes Requested',
  'Out of Stock',
];

function matchesProductFilter(
  product: BrandProductRecord,
  filter: ProductFilterKey,
): boolean {
  if (filter === 'All Products') return true;
  if (filter === 'Out of Stock') {
    return product.status === 'Out of Stock' || product.stockStatus === 'Out of Stock';
  }
  if (filter === 'Pending Approval') {
    return (
      product.status === 'Pending Approval' || product.revisionStatus === 'Pending Approval'
    );
  }
  return product.status === (filter as ProductWorkflowStatus);
}

export function BrandProductsPage() {
  useDocumentTitle('My Products');
  const { brand } = useAuth();
  const [products, setProducts] = useState<BrandProductRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<ProductFilterKey>('All Products');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const [previewProduct, setPreviewProduct] = useState<BrandProductRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BrandProductRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const configured = isSupabaseConfigured();

  const loadProducts = useCallback(async () => {
    if (!configured || !brand?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const rows = await productService.listBrandProducts(brand.id);
      setProducts(rows);
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [brand?.id, configured]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const filteredProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      if (!matchesProductFilter(p, statusFilter)) return false;
      if (query) {
        const hay = `${p.name} ${p.sku} ${p.productCategory} ${p.genderCategory}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [products, searchTerm, statusFilter]);

  async function handleConfirmDeleteOrArchive() {
    if (!deleteTarget || !brand?.id) return;
    setIsDeleting(true);
    setError(null);
    try {
      const outcome = await productService.deleteOrArchiveProduct(
        deleteTarget.id,
        brand.id,
        deleteTarget.hasOrders,
      );
      setFeedbackBanner(
        outcome === 'archived'
          ? `"${deleteTarget.name}" is linked to existing order records and was archived instead of permanently deleted.`
          : `"${deleteTarget.name}" was permanently removed from your catalog.`,
      );
      setDeleteTarget(null);
      await loadProducts();
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-stone-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Catalog Management"
          title="My Products"
          description="Create, inspect, and submit your sustainable pieces for OriginArc owner review prior to public Storefront listing."
        />
        <ButtonLink to={ROUTES.brand.newProduct} variant="primary" className="shrink-0">
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Add New Product
        </ButtonLink>
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to manage real brand products."
        />
      )}

      {feedbackBanner && (
        <AlertBanner
          tone="success"
          title="Catalog Updated"
          description={feedbackBanner}
        />
      )}

      {error && (
        <AlertBanner tone="warning" title="Action Notice" description={error} />
      )}

      {/* Search & Status Filters */}
      <div className="space-y-4 border border-stone-border bg-surface p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <label htmlFor="brand-products-search" className="sr-only">
              Search brand products
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-muted"
              aria-hidden="true"
            />
            <input
              id="brand-products-search"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search product name, SKU, or category..."
              className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster pl-9 pr-3 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none"
            />
          </div>

          <p className="font-sans text-xs uppercase tracking-wideLabel text-stone-muted">
            Showing <strong className="text-forest">{filteredProducts.length}</strong> of{' '}
            {products.length} products
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Product status filter">
          {FILTER_OPTIONS.map((option) => {
            const count = products.filter((p) => matchesProductFilter(p, option)).length;
            const isActive = statusFilter === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={isActive}
                onClick={() => setStatusFilter(option)}
                className={`inline-flex min-h-[2.25rem] items-center gap-1.5 border px-3 py-1 font-sans text-xs transition-colors ${
                  isActive
                    ? 'border-forest bg-forest text-alabaster'
                    : 'border-stone-border bg-alabaster text-forest hover:border-forest'
                }`}
              >
                <span>{option}</span>
                <span className={isActive ? 'text-alabaster/75' : 'text-stone-muted'}>
                  ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Products Table */}
      {isLoading ? (
        <div className="border border-stone-border bg-surface p-10 text-center font-sans text-sm text-stone-muted">
          Loading brand catalog...
        </div>
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          eyebrow="My Products"
          title={
            products.length === 0
              ? 'No products added yet'
              : 'No products match the selected filter'
          }
          description={
            products.length === 0
              ? 'Upload product photographs, INR pricing, inventory counts, and sustainability details to submit your first garment.'
              : 'Reset the filter or search query to inspect all of your brand listings.'
          }
          action={
            products.length === 0 ? (
              <ButtonLink to={ROUTES.brand.newProduct} variant="primary">
                Add New Product
              </ButtonLink>
            ) : (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setStatusFilter('All Products');
                  setSearchTerm('');
                }}
              >
                Clear Filters
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-x-auto border border-stone-border bg-surface">
          <table className="w-full min-w-[54rem] border-collapse text-left">
            <thead>
              <tr className="border-b border-stone-border bg-sand/40 font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-forest">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Selling Price</th>
                <th className="px-4 py-3">Available Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last Updated</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/70 font-sans text-sm">
              {filteredProducts.map((product) => {
                const primaryImage = product.images[0]?.publicUrl ?? '';
                return (
                  <tr key={product.id} className="align-middle hover:bg-alabaster/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-11 shrink-0 overflow-hidden border border-stone-border bg-sand/40">
                          <EditorialImage
                            src={primaryImage}
                            alt={product.name}
                            fallbackLabel={brand?.name ?? 'OriginArc'}
                          />
                        </div>
                        <div className="min-w-0 max-w-[16rem]">
                          <p className="truncate font-serif text-base font-medium text-forest">
                            {product.name}
                          </p>
                          <p className="font-mono text-[0.7rem] text-stone-subtle">
                            SKU: {product.sku}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-muted">
                      <span className="block font-medium text-forest">{product.productCategory}</span>
                      <span>{product.genderCategory}</span>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <span className="font-medium text-forest">
                        {formatCurrencyInr(product.sellingPriceInr)}
                      </span>
                      {product.originalPriceInr &&
                        product.originalPriceInr > product.sellingPriceInr && (
                          <span className="block text-xs text-stone-subtle line-through">
                            {formatCurrencyInr(product.originalPriceInr)}
                          </span>
                        )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium tabular-nums text-forest">
                          {product.stockQuantity}
                        </span>
                        <StockStatusBadge status={product.stockStatus} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <ProductStatusBadge status={product.status} />
                        <ProductRevisionBadge revisionStatus={product.revisionStatus} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-muted">
                      {new Date(product.updatedAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewProduct(product)}
                          aria-label={`View ${product.name}`}
                          className="inline-flex min-h-[2.1rem] items-center gap-1 border border-stone-border bg-alabaster px-2.5 text-xs font-medium text-forest hover:border-forest"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>View</span>
                        </button>
                        <Link
                          to={`/brand/products/${product.id}/edit`}
                          className="inline-flex min-h-[2.1rem] items-center gap-1 border border-forest bg-forest px-2.5 text-xs font-medium text-alabaster hover:bg-forest-light"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          aria-label={`${product.hasOrders ? 'Archive' : 'Delete'} ${product.name}`}
                          className="inline-flex min-h-[2.1rem] items-center justify-center border border-stone-border px-2 text-xs text-status-danger hover:border-status-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Product View Modal */}
      <ModalDialog
        isOpen={Boolean(previewProduct)}
        onClose={() => setPreviewProduct(null)}
        title={previewProduct?.name ?? 'Product Details'}
        subtitle={
          previewProduct
            ? `SKU ${previewProduct.sku} · ${previewProduct.genderCategory} / ${previewProduct.productCategory}`
            : undefined
        }
        className="w-[min(94dvw,56rem)]"
      >
        {previewProduct && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <ProductStatusBadge status={previewProduct.status} />
              <StockStatusBadge status={previewProduct.stockStatus} />
              <ProductRevisionBadge revisionStatus={previewProduct.revisionStatus} />
            </div>

            {(previewProduct.adminFeedback || previewProduct.rejectionReason) && (
              <AlertBanner
                tone="warning"
                title="OriginArc Admin Review Feedback"
                description={
                  previewProduct.adminFeedback ?? previewProduct.rejectionReason ?? ''
                }
              />
            )}

            <div className="grid gap-6 sm:grid-cols-12">
              <div className="space-y-2 sm:col-span-5">
                <div className="aspect-[3/4] overflow-hidden border border-stone-border bg-sand/40">
                  <EditorialImage
                    src={previewProduct.images[0]?.publicUrl ?? ''}
                    alt={previewProduct.images[0]?.altText ?? previewProduct.name}
                    fallbackLabel={brand?.name ?? 'OriginArc'}
                  />
                </div>
                {previewProduct.images.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {previewProduct.images.slice(1).map((img) => (
                      <div
                        key={img.id}
                        className="aspect-square overflow-hidden border border-stone-border bg-sand/40"
                      >
                        <EditorialImage
                          src={img.publicUrl}
                          alt={img.altText || previewProduct.name}
                          fallbackLabel="View"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-4 sm:col-span-7">
                <div>
                  <p className="font-sans text-xl font-medium text-forest tabular-nums">
                    {formatCurrencyInr(previewProduct.sellingPriceInr)}
                    {previewProduct.originalPriceInr &&
                      previewProduct.originalPriceInr > previewProduct.sellingPriceInr && (
                        <span className="ml-2 text-sm text-stone-subtle line-through">
                          {formatCurrencyInr(previewProduct.originalPriceInr)}
                        </span>
                      )}
                  </p>
                  {previewProduct.taxInfo && (
                    <p className="mt-0.5 text-xs text-stone-muted">{previewProduct.taxInfo}</p>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-forest">
                  {previewProduct.shortDescription}
                </p>
                {previewProduct.detailedDescription && (
                  <p className="text-xs leading-relaxed text-stone-muted">
                    {previewProduct.detailedDescription}
                  </p>
                )}

                <dl className="grid gap-3 border-t border-stone-border pt-4 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="uppercase tracking-wideLabel text-stone-muted">Material</dt>
                    <dd className="mt-0.5 text-forest">
                      {previewProduct.materialComposition || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="uppercase tracking-wideLabel text-stone-muted">Origin</dt>
                    <dd className="mt-0.5 text-forest">
                      {previewProduct.countryOfOrigin || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="uppercase tracking-wideLabel text-stone-muted">
                      Available Stock
                    </dt>
                    <dd className="mt-0.5 text-forest">{previewProduct.stockQuantity} units</dd>
                  </div>
                  <div>
                    <dt className="uppercase tracking-wideLabel text-stone-muted">Dispatch</dt>
                    <dd className="mt-0.5 text-forest">{previewProduct.dispatchTime || '—'}</dd>
                  </div>
                </dl>

                <div className="flex flex-wrap justify-end gap-3 border-t border-stone-border pt-4">
                  <ButtonLink
                    to={`/brand/products/${previewProduct.id}/edit`}
                    variant="primary"
                    onClick={() => setPreviewProduct(null)}
                  >
                    Edit Product
                  </ButtonLink>
                </div>
              </div>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Delete / Archive Confirmation Modal */}
      <ModalDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        title={deleteTarget?.hasOrders ? 'Archive Product' : 'Delete Product'}
        subtitle={deleteTarget?.name}
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-stone-muted">
              {deleteTarget.hasOrders
                ? 'This garment is linked to existing customer order records. To preserve order history and audit integrity, OriginArc will archive it rather than permanently delete it.'
                : 'Are you sure you want to permanently remove this product and its variants from your brand catalog? This action cannot be undone.'}
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="secondary"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={isDeleting}
                onClick={() => void handleConfirmDeleteOrArchive()}
              >
                {isDeleting
                  ? 'Processing...'
                  : deleteTarget.hasOrders
                    ? 'Confirm Archive'
                    : 'Confirm Delete'}
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
