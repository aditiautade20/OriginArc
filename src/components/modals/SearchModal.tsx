import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { EditorialImage } from '@/components/common';
import { ModalDialog } from '@/components/modals/ModalDialog';
import { ROUTES } from '@/constants';
import { PARTNER_BRANDS, SAMPLE_PRODUCTS } from '@/data/catalog';
import { useCurrency } from '@/hooks';

export interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const { formatPrice } = useCurrency();

  const normalized = query.trim().toLowerCase();

  const matchingBrands = useMemo(() => {
    if (!normalized) return PARTNER_BRANDS;
    return PARTNER_BRANDS.filter(
      (b) =>
        b.name.toLowerCase().includes(normalized) ||
        b.shortDescription.toLowerCase().includes(normalized) ||
        b.originCountry.toLowerCase().includes(normalized),
    );
  }, [normalized]);

  const matchingProducts = useMemo(() => {
    if (!normalized) return SAMPLE_PRODUCTS.slice(0, 4);
    return SAMPLE_PRODUCTS.filter(
      (p) =>
        p.title.toLowerCase().includes(normalized) ||
        p.brandName.toLowerCase().includes(normalized) ||
        p.materialSummary.toLowerCase().includes(normalized) ||
        p.circularityTag.toLowerCase().includes(normalized) ||
        p.categoryName.toLowerCase().includes(normalized),
    );
  }, [normalized]);

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Search OriginArc"
      subtitle="Searching curated partner brands and illustrative demo catalog items"
      className="w-[min(94dvw,44rem)]"
    >
      <div className="space-y-6">
        <div>
          <label
            htmlFor="marketplace-search-input"
            className="block font-sans text-xs font-medium uppercase tracking-wideLabel text-forest"
          >
            Search by garment, brand, or material
          </label>
          <div className="relative mt-2">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-muted"
              aria-hidden="true"
            />
            <input
              id="marketplace-search-input"
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Try: banana, linen, CALIDA, organic cotton, lounge..."
              className="min-h-[2.875rem] w-full border border-stone-border bg-surface pl-10 pr-4 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
              Partner Brands ({matchingBrands.length})
            </p>
            {matchingBrands.length > 0 ? (
              <ul className="mt-2 grid gap-2 sm:grid-cols-3">
                {matchingBrands.map((brand) => (
                  <li key={brand.slug}>
                    <Link
                      to={`/brands/${brand.slug}`}
                      onClick={onClose}
                      className="flex items-center justify-between border border-stone-border bg-surface px-3.5 py-2.5 text-sm font-medium text-forest transition-colors hover:border-forest hover:bg-sand/50"
                    >
                      <span>{brand.name}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-stone-muted">No matching partner brands.</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
                Sample Catalog Results ({matchingProducts.length})
              </p>
              <Link
                to={`${ROUTES.public.shop}${normalized ? `?q=${encodeURIComponent(query.trim())}` : ''}`}
                onClick={onClose}
                className="font-sans text-xs font-medium text-forest underline hover:text-terracotta"
              >
                Open in Shop All
              </Link>
            </div>

            {matchingProducts.length > 0 ? (
              <ul className="mt-2 divide-y divide-stone-border border border-stone-border bg-surface">
                {matchingProducts.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={onClose}
                      className="flex items-center gap-3.5 p-3 transition-colors hover:bg-sand/40"
                    >
                      <div className="h-14 w-11 shrink-0 overflow-hidden">
                        <EditorialImage
                          src={item.image}
                          alt={item.imageAlt}
                          fallbackLabel={item.brandName}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-sans text-[0.65rem] uppercase tracking-editorial text-terracotta">
                          {item.brandName} · Demo Sample
                        </p>
                        <p className="truncate font-serif text-lg text-forest">{item.title}</p>
                        <p className="truncate font-sans text-xs text-stone-muted">
                          {item.materialSummary}
                        </p>
                      </div>
                      <span className="shrink-0 font-sans text-xs font-medium text-forest tabular-nums">
                        {formatPrice(item.priceInr)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 border border-stone-border bg-surface p-4 text-xs text-stone-muted">
                No sample products matched &ldquo;{query}&rdquo;. Try clearing your search or
                visiting Material Lab.
              </p>
            )}
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
