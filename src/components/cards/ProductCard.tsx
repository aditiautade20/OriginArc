import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { Badge, EditorialImage } from '@/components/common';
import { useCart, useCurrency, useWishlist } from '@/hooks';
import type { SampleProduct } from '@/types';

export interface ProductCardProps {
  product: SampleProduct;
  onQuickView: (product: SampleProduct) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { formatPrice } = useCurrency();
  const { addItem } = useCart();
  const { isSaved, toggleWishlist } = useWishlist();
  const saved = isSaved(product.slug);

  return (
    <article className="group flex flex-col border border-stone-border bg-surface transition-colors duration-300 ease-editorial hover:border-forest/50">
      <div className="relative aspect-[3/4] overflow-hidden bg-sand/40">
        <Link to={`/product/${product.slug}`} className="block h-full w-full">
          <EditorialImage
            src={product.image}
            alt={product.imageAlt}
            fallbackLabel={product.brandName}
            imgClassName="transition-transform duration-700 ease-editorial group-hover:scale-[1.03]"
          />
        </Link>

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <Badge tone="sand" className="bg-alabaster/90 backdrop-blur-sm">
            {product.circularityTag}
          </Badge>
          <button
            type="button"
            onClick={() => void toggleWishlist(product.slug)}
            aria-label={saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
            aria-pressed={saved}
            className="pointer-events-auto inline-flex min-h-[2.25rem] min-w-[2.25rem] items-center justify-center border border-stone-border bg-alabaster/90 text-forest backdrop-blur-sm transition-colors hover:border-terracotta"
          >
            <Heart
              className={`h-4 w-4 ${saved ? 'fill-terracotta text-terracotta' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="absolute inset-x-3 bottom-3 flex gap-2 opacity-100 transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <button
            type="button"
            onClick={() => onQuickView(product)}
            className="inline-flex min-h-[2.5rem] flex-1 items-center justify-center gap-1.5 border border-forest/20 bg-alabaster/95 px-3 font-sans text-[0.6875rem] font-medium uppercase tracking-wideLabel text-forest backdrop-blur-sm transition-colors hover:bg-forest hover:text-alabaster"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quick View</span>
          </button>
          <button
            type="button"
            onClick={() => addItem(product)}
            aria-label={`Add ${product.title} to shopping bag`}
            className="inline-flex min-h-[2.5rem] items-center justify-center gap-1.5 border border-forest bg-forest px-3.5 font-sans text-[0.6875rem] font-medium uppercase tracking-wideLabel text-alabaster transition-colors hover:bg-forest-light"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <p className="font-sans text-[0.6875rem] font-medium uppercase tracking-editorial text-terracotta">
            {product.brandName}
          </p>
          <h3 className="mt-1.5 font-serif text-xl font-medium leading-snug text-forest">
            <Link to={`/product/${product.slug}`} className="hover:underline">
              {product.title}
            </Link>
          </h3>
          <p className="mt-1.5 font-sans text-xs text-stone-muted">{product.materialSummary}</p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-stone-border/70 pt-3">
          <span className="font-sans text-sm font-medium text-forest tabular-nums">
            {formatPrice(product.priceInr)}
          </span>
          <span className="font-sans text-[0.6875rem] text-stone-subtle">
            {product.sizes.join(' · ')}
          </span>
        </div>
      </div>
    </article>
  );
}
