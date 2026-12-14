import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { Badge, Button, EditorialImage } from '@/components/common';
import { ModalDialog } from '@/components/modals/ModalDialog';
import { useCart, useCurrency } from '@/hooks';
import type { SampleProduct } from '@/types';
import { cn } from '@/utils';

export interface QuickViewModalProps {
  product: SampleProduct | null;
  onClose: () => void;
}

export function QuickViewModal({ product, onClose }: QuickViewModalProps) {
  const { formatPrice } = useCurrency();
  const { addItem } = useCart();
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  if (!product) {
    return null;
  }

  const activeSize =
    selectedSize && product.sizes.includes(selectedSize)
      ? selectedSize
      : product.sizes[0] ?? 'One Size';

  function handleAddToBag() {
    if (!product) return;
    addItem(product, activeSize);
    onClose();
  }

  return (
    <ModalDialog
      isOpen={Boolean(product)}
      onClose={onClose}
      title={product.title}
      subtitle={`${product.brandName} · ${
        product.isDemoData ? 'Illustrative Demo Catalog Entry' : `${product.mainCategory} · ${product.productCategory}`
      }`}
      className="w-[min(94dvw,52rem)]"
    >
      <div className="grid gap-6 sm:grid-cols-12">
        <div className="sm:col-span-5">
          <div className="aspect-[3/4] overflow-hidden border border-stone-border bg-sand/40">
            <EditorialImage
              src={product.image}
              alt={product.imageAlt}
              fallbackLabel={product.brandName}
            />
          </div>
        </div>

        <div className="flex flex-col justify-between gap-5 sm:col-span-7">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="terracotta">{product.circularityTag}</Badge>
              <Badge tone={product.isDemoData ? 'sand' : 'forest'}>
                {product.isDemoData ? 'Demo Catalog Sample' : 'Approved Partner Product'}
              </Badge>
            </div>

            <p className="font-sans text-xl font-medium text-forest tabular-nums">
              {formatPrice(product.priceInr)}
            </p>

            <p className="font-sans text-sm leading-relaxed text-stone-muted">
              {product.materialSummary}
            </p>

            <div className="border-l-2 border-stone-border pl-3 text-xs leading-relaxed text-stone-muted">
              {product.provenanceNote}
            </div>

            <div>
              <p className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest">
                Select Size
              </p>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Available sizes">
                {product.sizes.map((size) => {
                  const isActive = size === activeSize;
                  return (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedSize(size)}
                      className={cn(
                        'min-h-[2.5rem] min-w-[2.75rem] border px-3 font-sans text-xs font-medium transition-colors',
                        isActive
                          ? 'border-forest bg-forest text-alabaster'
                          : 'border-stone-border bg-surface text-forest hover:border-forest',
                      )}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-stone-border pt-4">
            <Button type="button" variant="primary" className="w-full" onClick={handleAddToBag}>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Add to Bag ({activeSize})
            </Button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Link
                to={`/product/${product.slug}`}
                onClick={onClose}
                className="inline-flex items-center gap-1.5 font-sans text-xs font-medium uppercase tracking-wideLabel text-forest hover:text-terracotta"
              >
                Full Product Page
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                to={`/brands/${product.brandSlug}`}
                onClick={onClose}
                className="inline-flex items-center gap-1.5 font-sans text-xs font-medium uppercase tracking-wideLabel text-stone-muted hover:text-forest"
              >
                {product.brandName} Profile
              </Link>
            </div>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
