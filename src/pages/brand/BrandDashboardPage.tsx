import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PlusCircle } from 'lucide-react';
import {
  Badge,
  ButtonLink,
  ProductRevisionBadge,
  ProductStatusBadge,
  SectionHeading,
  StockStatusBadge,
} from '@/components/common';
import { MetricCard } from '@/components/cards';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { ROUTES } from '@/constants';
import { useAuth, useDocumentTitle } from '@/hooks';
import { brandProfileService, isSupabaseConfigured, productService } from '@/services';
import type { BrandProductRecord } from '@/types';
import { formatCurrencyInr, mapAuthErrorToFriendlyMessage } from '@/utils';

export function BrandDashboardPage() {
  useDocumentTitle('Brand Dashboard');
  const { brand, user } = useAuth();
  const [products, setProducts] = useState<BrandProductRecord[]>([]);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const configured = isSupabaseConfigured();

  const loadData = useCallback(async () => {
    if (!configured || !brand?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const [items, resolvedLogo] = await Promise.all([
        productService.listBrandProducts(brand.id),
        brandProfileService.resolveBrandLogoDisplayUrl(brand.logoUrl),
      ]);
      setProducts(items);
      setLogoUrl(resolvedLogo);
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [brand?.id, brand?.logoUrl, configured]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const metrics = useMemo(() => {
    const total = products.length;
    const published = products.filter((p) => p.status === 'Published').length;
    const pending = products.filter(
      (p) => p.status === 'Pending Approval' || p.revisionStatus === 'Pending Approval',
    ).length;
    const rejected = products.filter(
      (p) => p.status === 'Rejected' || p.revisionStatus === 'Rejected',
    ).length;
    const lowStock = products.filter((p) => p.stockStatus === 'Low Stock').length;
    const outOfStock = products.filter(
      (p) => p.stockStatus === 'Out of Stock' || p.status === 'Out of Stock',
    ).length;

    return {
      total,
      published,
      pending,
      rejected,
      lowStock,
      outOfStock,
    };
  }, [products]);

  const attentionProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.status === 'Changes Requested' ||
          p.status === 'Rejected' ||
          p.revisionStatus === 'Changes Requested' ||
          p.revisionStatus === 'Rejected',
      ),
    [products],
  );

  const recentProducts = useMemo(() => products.slice(0, 6), [products]);

  if (!configured) {
    return (
      <div className="space-y-6">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Brand Partner Studio"
          title="Studio Overview"
          description="Connect Supabase credentials to load your live brand metrics and product submissions."
        />
        <AlertBanner
          tone="warning"
          title="Supabase environment variables missing"
          description="Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local and run migrations 0001 through 0004 to activate your Brand Partner dashboard."
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Brand Identity Studio Header */}
      <section className="border border-stone-border bg-surface p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden border border-stone-border bg-alabaster">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={`${brand?.name ?? 'Brand'} logo`}
                  className="h-full w-full object-contain p-1.5"
                />
              ) : (
                <span className="font-serif text-2xl font-semibold text-forest">
                  {brand?.name?.charAt(0).toUpperCase() ?? 'B'}
                </span>
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="forest">Approved Brand Partner</Badge>
                {brand?.slug && (
                  <span className="font-mono text-xs text-stone-subtle">/brands/{brand.slug}</span>
                )}
              </div>
              <h1 id="main-content" tabIndex={-1} className="mt-1.5 font-serif text-3xl text-forest">
                {brand?.name ?? 'Brand Partner Overview'}
              </h1>
              {user?.email && (
                <p className="mt-0.5 font-sans text-xs text-stone-muted">Signed in as {user.email}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <ButtonLink to={ROUTES.brand.newProduct} variant="primary">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Add New Product
            </ButtonLink>
            <ButtonLink to={ROUTES.brand.products} variant="secondary">
              My Products
            </ButtonLink>
          </div>
        </div>
      </section>

      {error && (
        <AlertBanner tone="warning" title="Unable to load brand metrics" description={error} />
      )}

      {/* Real Database Summary Metrics */}
      <section aria-label="Catalog metrics">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <MetricCard
            label="Total Products"
            value={isLoading ? '…' : String(metrics.total)}
            helper="Active non-archived listings"
          />
          <MetricCard
            label="Published"
            value={isLoading ? '…' : String(metrics.published)}
            helper="Live on OriginArc Shop"
          />
          <MetricCard
            label="Pending Approval"
            value={isLoading ? '…' : String(metrics.pending)}
            helper="In owner review queue"
          />
          <MetricCard
            label="Rejected"
            value={isLoading ? '…' : String(metrics.rejected)}
            helper="Requires revision or removal"
          />
          <MetricCard
            label="Low Stock"
            value={isLoading ? '…' : String(metrics.lowStock)}
            helper="At or below threshold"
          />
          <MetricCard
            label="Out of Stock"
            value={isLoading ? '…' : String(metrics.outOfStock)}
            helper="Zero available inventory"
          />
        </div>
      </section>

      {/* Action Required / Admin Feedback Section */}
      {attentionProducts.length > 0 && (
        <section className="space-y-4">
          <SectionHeading
            as="h2"
            eyebrow="Action Required"
            title="Products Requiring Changes or Review Follow-up"
            description="Inspect OriginArc admin feedback and update your listing before resubmitting for publication."
          />
          <div className="grid gap-4 md:grid-cols-2">
            {attentionProducts.map((product) => (
              <article key={product.id} className="border border-terracotta/40 bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-xl text-forest">{product.name}</h3>
                    <p className="font-mono text-xs text-stone-subtle">SKU: {product.sku}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <ProductStatusBadge status={product.status} />
                    <ProductRevisionBadge revisionStatus={product.revisionStatus} />
                  </div>
                </div>
                {(product.adminFeedback || product.rejectionReason) && (
                  <p className="mt-3 border-l-2 border-terracotta pl-3 font-sans text-xs leading-relaxed text-forest">
                    {product.adminFeedback ?? product.rejectionReason}
                  </p>
                )}
                <div className="mt-4">
                  <Link
                    to={`/brand/products/${product.id}/edit`}
                    className="inline-flex items-center gap-1.5 font-sans text-xs font-medium uppercase tracking-wideLabel text-terracotta hover:underline"
                  >
                    <span>Edit &amp; Resubmit</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Recent Activity */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            as="h2"
            eyebrow="Studio Activity"
            title="Recently Added &amp; Updated Products"
            description="Latest catalog submissions, approval decisions, and inventory states from your Supabase catalog."
          />
          <Link
            to={ROUTES.brand.inventory}
            className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest underline-offset-4 hover:underline"
          >
            Manage Inventory &rarr;
          </Link>
        </div>

        {isLoading ? (
          <div className="border border-stone-border bg-surface p-8 text-center font-sans text-sm text-stone-muted">
            Loading recent studio activity...
          </div>
        ) : recentProducts.length === 0 ? (
          <EmptyState
            eyebrow="Studio Catalog"
            title="No products submitted yet"
            description="Start by saving a draft or submitting your first sustainable garment for OriginArc owner approval."
            action={
              <ButtonLink to={ROUTES.brand.newProduct} variant="primary">
                Add New Product
              </ButtonLink>
            }
          />
        ) : (
          <div className="overflow-x-auto border border-stone-border bg-surface">
            <table className="w-full min-w-[44rem] border-collapse text-left">
              <thead>
                <tr className="border-b border-stone-border bg-sand/40 font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-forest">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Approval Status</th>
                  <th className="px-4 py-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/70 font-sans text-sm">
                {recentProducts.map((product) => {
                  const thumb = product.images[0]?.publicUrl;
                  return (
                    <tr key={product.id} className="hover:bg-alabaster/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-10 shrink-0 overflow-hidden border border-stone-border bg-sand/40">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[0.6rem] text-stone-muted">
                                OA
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <Link
                              to={`/brand/products/${product.id}/edit`}
                              className="block truncate font-serif text-base font-medium text-forest hover:underline"
                            >
                              {product.name}
                            </Link>
                            <span className="font-mono text-[0.7rem] text-stone-subtle">
                              {product.sku}
                            </span>
                          </div>
                        </div>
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
                        <div className="flex flex-wrap items-center gap-1.5">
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
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
