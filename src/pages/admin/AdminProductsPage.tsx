import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  MessageSquare,
  Search,
  XCircle,
} from 'lucide-react';
import {
  Button,
  EditorialImage,
  ProductRevisionBadge,
  ProductStatusBadge,
  SectionHeading,
  StockStatusBadge,
} from '@/components/common';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { ModalDialog } from '@/components/modals';
import { useDocumentTitle } from '@/hooks';
import { isSupabaseConfigured, productService } from '@/services';
import type {
  AdminProductReviewAction,
  BrandProductRecord,
  ProductWorkflowStatus,
} from '@/types';
import { formatCurrencyInr, mapAuthErrorToFriendlyMessage } from '@/utils';

type AdminProductFilter =
  | 'All'
  | 'Pending Approval'
  | 'Pending Revision'
  | 'Changes Requested'
  | 'Published'
  | 'Rejected';

const ADMIN_FILTER_TABS: AdminProductFilter[] = [
  'All',
  'Pending Approval',
  'Pending Revision',
  'Changes Requested',
  'Published',
  'Rejected',
];

export function AdminProductsPage() {
  useDocumentTitle('Product Approvals');
  const configured = isSupabaseConfigured();

  const [products, setProducts] = useState<BrandProductRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<AdminProductFilter>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<BrandProductRecord | null>(null);
  const [feedbackInput, setFeedbackInput] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [isActing, setIsActing] = useState(false);

  const loadProducts = useCallback(async () => {
    if (!configured) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadError(null);
    try {
      const list = await productService.listProductsForAdmin({
        status: statusFilter as ProductWorkflowStatus | 'Pending Revision' | 'All',
        search: searchTerm,
      });
      setProducts(list);
    } catch (err) {
      setLoadError(mapAuthErrorToFriendlyMessage(err));
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  }, [configured, searchTerm, statusFilter]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  async function handleReviewAction(action: AdminProductReviewAction) {
    if (!selectedProduct) return;
    setActionError(null);
    setActionSuccess(null);

    if ((action === 'reject' || action === 'request_changes') && !feedbackInput.trim()) {
      setActionError(
        action === 'reject'
          ? 'Please enter a rejection reason before rejecting this product.'
          : 'Please describe what changes the brand must make.',
      );
      return;
    }

    setIsActing(true);
    try {
      const updated = await productService.reviewProductSubmission(
        selectedProduct.id,
        action,
        feedbackInput,
      );
      setSelectedProduct(updated);
      setActionSuccess(
        action === 'approve'
          ? `"${updated.name}" is now Published and eligible for public display in the OriginArc Shop.`
          : action === 'request_changes'
            ? 'Changes requested. The brand partner can inspect your feedback and resubmit.'
            : 'Product rejected and excluded from public Shop display.',
      );
      setFeedbackInput('');
      await loadProducts();
    } catch (err) {
      setActionError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsActing(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-stone-border pb-6">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Catalog Governance"
          title="Product Approvals"
          description="Inspect brand-submitted garments, photography, INR pricing, sustainability notes, and post-publication revisions. Only approved products appear on the customer-facing Shop."
        />
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to review live brand product submissions."
        />
      )}

      {loadError && (
        <AlertBanner tone="warning" title="Queue Error" description={loadError} />
      )}

      {/* Filters & Search */}
      <div className="space-y-4 border border-stone-border bg-surface p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <label htmlFor="admin-products-search" className="sr-only">
              Search product submissions
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-muted"
              aria-hidden="true"
            />
            <input
              id="admin-products-search"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by product name or SKU..."
              className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster pl-9 pr-3 font-sans text-sm text-forest"
            />
          </div>
          <p className="font-sans text-xs uppercase tracking-wideLabel text-stone-muted">
            <strong className="text-forest">{products.length}</strong> listing(s) in view
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Approval filter tabs">
          {ADMIN_FILTER_TABS.map((tab) => {
            const isActive = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                aria-pressed={isActive}
                onClick={() => setStatusFilter(tab)}
                className={`min-h-[2.25rem] border px-3 font-sans text-xs transition-colors ${
                  isActive
                    ? 'border-forest bg-forest text-alabaster'
                    : 'border-stone-border bg-alabaster text-forest hover:border-forest'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Review Table */}
      {isLoading ? (
        <div className="border border-stone-border bg-surface p-10 text-center font-sans text-sm text-stone-muted">
          Loading submitted products...
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          eyebrow="Product Queue"
          title="No products match the current filter"
          description="Submitted products from approved partner brands appear here in real time for owner approval."
        />
      ) : (
        <div className="overflow-x-auto border border-stone-border bg-surface">
          <table className="w-full min-w-[54rem] border-collapse text-left">
            <thead>
              <tr className="border-b border-stone-border bg-sand/40 font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-forest">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Brand</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/70 font-sans text-sm">
              {products.map((product) => {
                const thumb = product.images[0]?.publicUrl ?? '';
                return (
                  <tr key={product.id} className="hover:bg-alabaster/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-11 shrink-0 overflow-hidden border border-stone-border bg-sand/40">
                          <EditorialImage
                            src={thumb}
                            alt={product.name}
                            fallbackLabel={product.brandName ?? 'Brand'}
                          />
                        </div>
                        <div className="min-w-0 max-w-[15rem]">
                          <p className="truncate font-serif text-base font-medium text-forest">
                            {product.name}
                          </p>
                          <p className="font-mono text-[0.7rem] text-stone-subtle">
                            {product.sku}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-forest">
                      {product.brandName ?? 'Partner Brand'}
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-muted">
                      {product.genderCategory} · {product.productCategory}
                    </td>
                    <td className="px-4 py-3 font-medium tabular-nums text-forest">
                      {formatCurrencyInr(product.sellingPriceInr)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums text-forest">{product.stockQuantity}</span>
                        <StockStatusBadge status={product.stockStatus} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <ProductStatusBadge status={product.status} />
                        <ProductRevisionBadge revisionStatus={product.revisionStatus} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setSelectedProduct(product);
                          setFeedbackInput('');
                          setActionError(null);
                          setActionSuccess(null);
                        }}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Review Details</span>
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Owner Product Review Modal */}
      <ModalDialog
        isOpen={Boolean(selectedProduct)}
        onClose={() => !isActing && setSelectedProduct(null)}
        title={selectedProduct?.name ?? 'Review Product Submission'}
        subtitle={
          selectedProduct
            ? `${selectedProduct.brandName ?? 'Partner Brand'} · SKU ${selectedProduct.sku}`
            : undefined
        }
        className="w-[min(95dvw,60rem)]"
      >
        {selectedProduct && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <ProductStatusBadge status={selectedProduct.status} />
              <StockStatusBadge status={selectedProduct.stockStatus} />
              <ProductRevisionBadge revisionStatus={selectedProduct.revisionStatus} />
            </div>

            {actionSuccess && (
              <AlertBanner tone="success" title="Review Recorded" description={actionSuccess} />
            )}
            {actionError && (
              <AlertBanner tone="warning" title="Review Required" description={actionError} />
            )}

            {selectedProduct.pendingRevision &&
              selectedProduct.revisionStatus === 'Pending Approval' && (
                <div className="border border-terracotta/50 bg-sand/50 p-4">
                  <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                    Pending Post-Publication Changes
                  </p>
                  <p className="mt-1 text-xs text-forest">
                    Approving this product merges these queued changes onto the live storefront:
                  </p>
                  <pre className="mt-2 max-h-40 overflow-auto bg-alabaster p-3 font-mono text-[0.7rem] text-forest">
                    {JSON.stringify(selectedProduct.pendingRevision, null, 2)}
                  </pre>
                </div>
              )}

            {/* Uploaded Images Gallery */}
            {selectedProduct.images.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {selectedProduct.images.map((img) => (
                  <div key={img.id} className="space-y-1 border border-stone-border p-1.5">
                    <div className="aspect-[3/4] overflow-hidden bg-sand/40">
                      <EditorialImage
                        src={img.publicUrl}
                        alt={img.altText || selectedProduct.name}
                        fallbackLabel={img.imageRole}
                      />
                    </div>
                    <p className="truncate font-mono text-[0.65rem] uppercase text-stone-muted">
                      {img.imageRole}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="grid gap-4 border-y border-stone-border py-4 text-xs sm:grid-cols-2">
              <div>
                <p className="font-semibold uppercase tracking-wideLabel text-stone-muted">
                  Pricing &amp; Category
                </p>
                <p className="mt-1 text-sm font-medium text-forest tabular-nums">
                  {formatCurrencyInr(selectedProduct.sellingPriceInr)}
                  {selectedProduct.originalPriceInr && (
                    <span className="ml-2 text-xs text-stone-subtle line-through">
                      {formatCurrencyInr(selectedProduct.originalPriceInr)}
                    </span>
                  )}
                </p>
                <p className="mt-1 text-stone-muted">
                  {selectedProduct.genderCategory} · {selectedProduct.productCategory}
                </p>
                {selectedProduct.taxInfo && (
                  <p className="text-stone-subtle">{selectedProduct.taxInfo}</p>
                )}
              </div>

              <div>
                <p className="font-semibold uppercase tracking-wideLabel text-stone-muted">
                  Materials &amp; Provenance
                </p>
                <p className="mt-1 text-forest">
                  {selectedProduct.materialComposition || 'No composition provided'}
                </p>
                <p className="mt-1 text-stone-muted">
                  Origin: {selectedProduct.countryOfOrigin || 'Not specified'} · Dispatch:{' '}
                  {selectedProduct.dispatchTime || 'Not specified'}
                </p>
                {selectedProduct.certificationsClaimed && (
                  <p className="mt-1 text-terracotta">
                    Claimed certs (verify before endorsing):{' '}
                    {selectedProduct.certificationsClaimed}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2 text-xs text-forest">
              <p className="font-semibold uppercase tracking-wideLabel text-stone-muted">
                Descriptions &amp; Circularity
              </p>
              <p>{selectedProduct.shortDescription}</p>
              {selectedProduct.detailedDescription && (
                <p className="text-stone-muted">{selectedProduct.detailedDescription}</p>
              )}
              {selectedProduct.sustainableMaterials && (
                <p>
                  <strong>Sustainable Materials:</strong>{' '}
                  {selectedProduct.sustainableMaterials}
                </p>
              )}
              {selectedProduct.endOfLifeInstructions && (
                <p>
                  <strong>End-of-Life:</strong> {selectedProduct.endOfLifeInstructions}
                </p>
              )}
            </div>

            {/* Admin Feedback & Review Actions */}
            <div className="space-y-3 border-t border-stone-border pt-4">
              <label
                htmlFor="admin-product-feedback"
                className="block font-sans text-xs font-semibold uppercase tracking-wideLabel text-forest"
              >
                Admin Review Notes / Change Request or Rejection Reason
              </label>
              <textarea
                id="admin-product-feedback"
                rows={3}
                value={feedbackInput}
                onChange={(e) => setFeedbackInput(e.target.value)}
                placeholder="Required for Reject or Request Changes; optional confirmation note for Approve..."
                className="w-full border border-stone-border bg-alabaster px-3.5 py-2.5 font-sans text-sm text-forest"
              />

              <div className="flex flex-wrap justify-end gap-3 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isActing}
                  onClick={() => void handleReviewAction('reject')}
                >
                  <XCircle className="h-4 w-4 text-status-danger" aria-hidden="true" />
                  <span>Reject</span>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isActing}
                  onClick={() => void handleReviewAction('request_changes')}
                >
                  <MessageSquare className="h-4 w-4 text-terracotta" aria-hidden="true" />
                  <span>Request Changes</span>
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  disabled={isActing}
                  onClick={() => void handleReviewAction('approve')}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Approve &amp; Publish</span>
                </Button>
              </div>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
