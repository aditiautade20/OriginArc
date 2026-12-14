import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, Search } from 'lucide-react';
import {
  Button,
  ButtonLink,
  SectionHeading,
  StockStatusBadge,
} from '@/components/common';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { ROUTES } from '@/constants';
import { useAuth, useDocumentTitle } from '@/hooks';
import {
  computeStockStatusLocal,
  isSupabaseConfigured,
  productService,
} from '@/services';
import type { BrandProductRecord, StockStatus } from '@/types';
import { mapAuthErrorToFriendlyMessage } from '@/utils';

type StockFilterKey = 'All' | StockStatus;

export function BrandInventoryPage() {
  useDocumentTitle('Inventory Management');
  const { brand, user } = useAuth();
  const configured = isSupabaseConfigured();

  const [products, setProducts] = useState<BrandProductRecord[]>([]);
  const [stockFilter, setStockFilter] = useState<StockFilterKey>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [draftQuantities, setDraftQuantities] = useState<Record<string, number>>({});
  const [draftThresholds, setDraftThresholds] = useState<Record<string, number>>({});
  const [savingProductId, setSavingProductId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadInventory = useCallback(async () => {
    if (!configured || !brand?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const items = await productService.listBrandProducts(brand.id);
      setProducts(items);

      const nextQty: Record<string, number> = {};
      const nextThresholds: Record<string, number> = {};
      for (const product of items) {
        nextThresholds[product.id] = product.lowStockThreshold;
        for (const inv of product.inventory) {
          nextQty[inv.id] = inv.quantityAvailable;
        }
      }
      setDraftQuantities(nextQty);
      setDraftThresholds(nextThresholds);
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [brand?.id, configured]);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const filteredProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      if (stockFilter !== 'All' && p.stockStatus !== stockFilter) {
        return false;
      }
      if (query) {
        const hay = `${p.name} ${p.sku} ${p.variants.map((v) => `${v.sku} ${v.size ?? ''} ${v.color ?? ''}`).join(' ')}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [products, searchTerm, stockFilter]);

  async function handleSaveProductStock(product: BrandProductRecord) {
    if (!brand?.id || !user?.id) return;
    setSavingProductId(product.id);
    setError(null);
    setSuccessMsg(null);
    try {
      await productService.updateProductInventory({
        productId: product.id,
        brandId: brand.id,
        userId: user.id,
        lowStockThreshold: draftThresholds[product.id] ?? product.lowStockThreshold,
        items: product.inventory.map((inv) => ({
          inventoryId: inv.id,
          variantId: inv.variantId,
          quantityAvailable: draftQuantities[inv.id] ?? inv.quantityAvailable,
        })),
      });
      setSuccessMsg(`Inventory updated for "${product.name}".`);
      await loadInventory();
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setSavingProductId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-stone-border pb-6">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Stock Control"
          title="Inventory Management"
          description="Manage actual SKU and variant-level stock quantities stored in Supabase. Stock indicators update automatically between In Stock, Low Stock, and Out of Stock."
        />
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to view and update live inventory records."
        />
      )}

      {successMsg && <AlertBanner tone="success" title="Inventory Saved" description={successMsg} />}
      {error && <AlertBanner tone="warning" title="Inventory Notice" description={error} />}

      <div className="flex flex-col gap-4 border border-stone-border bg-surface p-5 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <label htmlFor="inventory-search" className="sr-only">
            Search inventory SKUs
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-muted"
            aria-hidden="true"
          />
          <input
            id="inventory-search"
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by product name, SKU, size, or colour..."
            className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster pl-9 pr-3 font-sans text-sm text-forest focus:border-forest focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Stock status filter">
          {(['All', 'In Stock', 'Low Stock', 'Out of Stock'] as StockFilterKey[]).map(
            (key) => {
              const isActive = stockFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setStockFilter(key)}
                  className={`min-h-[2.25rem] border px-3 font-sans text-xs transition-colors ${
                    isActive
                      ? 'border-forest bg-forest text-alabaster'
                      : 'border-stone-border bg-alabaster text-forest hover:border-forest'
                  }`}
                >
                  {key}
                </button>
              );
            },
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="border border-stone-border bg-surface p-10 text-center font-sans text-sm text-stone-muted">
          Loading brand inventory...
        </div>
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          eyebrow="Inventory"
          title="No matching inventory records"
          description="Add a product with stock quantities first or adjust your inventory filter."
          action={
            <ButtonLink to={ROUTES.brand.newProduct} variant="primary">
              Add New Product
            </ButtonLink>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredProducts.map((product) => {
            const threshold = draftThresholds[product.id] ?? product.lowStockThreshold;
            const totalDraft = product.inventory.reduce(
              (sum, inv) => sum + (draftQuantities[inv.id] ?? inv.quantityAvailable),
              0,
            );
            const liveProductStatus = computeStockStatusLocal(totalDraft, threshold);

            return (
              <section
                key={product.id}
                className="border border-stone-border bg-surface p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-border pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        to={`/brand/products/${product.id}/edit`}
                        className="font-serif text-xl font-medium text-forest hover:underline"
                      >
                        {product.name}
                      </Link>
                      <StockStatusBadge status={liveProductStatus} />
                    </div>
                    <p className="mt-1 font-mono text-xs text-stone-subtle">
                      Base SKU: {product.sku} · Total Available: {totalDraft} units
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2 font-sans text-xs text-stone-muted">
                      <span>Low-stock alert at:</span>
                      <input
                        type="number"
                        min="0"
                        value={threshold}
                        onChange={(e) =>
                          setDraftThresholds((prev) => ({
                            ...prev,
                            [product.id]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="min-h-[2.1rem] w-16 border border-stone-border bg-alabaster px-2 text-center text-forest"
                      />
                    </label>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={savingProductId === product.id}
                      onClick={() => void handleSaveProductStock(product)}
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {savingProductId === product.id ? 'Saving...' : 'Update Stock'}
                      </span>
                    </Button>
                  </div>
                </div>

                {product.inventory.length === 0 ? (
                  <p className="pt-4 font-sans text-xs text-stone-muted">
                    No inventory rows found.{' '}
                    <Link
                      to={`/brand/products/${product.id}/edit`}
                      className="text-terracotta underline"
                    >
                      Edit product
                    </Link>{' '}
                    to initialize stock quantities.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[36rem] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-stone-border/70 font-semibold uppercase tracking-wideLabel text-stone-muted">
                          <th className="py-2 pr-4">SKU</th>
                          <th className="py-2 pr-4">Variant (Size / Colour)</th>
                          <th className="py-2 pr-4">Available Quantity</th>
                          <th className="py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-border/50">
                        {product.inventory.map((inv) => {
                          const variant = inv.variantId
                            ? product.variants.find((v) => v.id === inv.variantId)
                            : undefined;
                          const qty = draftQuantities[inv.id] ?? inv.quantityAvailable;
                          const rowStatus = computeStockStatusLocal(qty, threshold);

                          return (
                            <tr key={inv.id}>
                              <td className="py-2.5 pr-4 font-mono text-forest">{inv.sku}</td>
                              <td className="py-2.5 pr-4 text-stone-muted">
                                {variant
                                  ? [variant.size, variant.color].filter(Boolean).join(' · ') ||
                                    'Default Variant'
                                  : product.sizeOptions.length > 0 || product.colorOptions.length > 0
                                    ? `${product.sizeOptions.join(', ') || 'Standard'}${
                                        product.colorOptions.length > 0
                                          ? ` / ${product.colorOptions.join(', ')}`
                                          : ''
                                      }`
                                    : 'Standard Single SKU'}
                              </td>
                              <td className="py-2.5 pr-4">
                                <input
                                  type="number"
                                  min="0"
                                  aria-label={`Quantity for ${inv.sku}`}
                                  value={qty}
                                  onChange={(e) =>
                                    setDraftQuantities((prev) => ({
                                      ...prev,
                                      [inv.id]: Math.max(0, Number(e.target.value) || 0),
                                    }))
                                  }
                                  className="min-h-[2.1rem] w-24 border border-stone-border bg-alabaster px-2.5 text-forest tabular-nums"
                                />
                              </td>
                              <td className="py-2.5">
                                <StockStatusBadge status={rowStatus} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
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
