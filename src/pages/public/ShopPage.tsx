import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Badge, Button, SectionHeading } from '@/components/common';
import { ProductCard } from '@/components/cards';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { PageContainer } from '@/components/layout';
import { QuickViewModal } from '@/components/modals';
import {
  MAIN_CATEGORIES,
  PARTNER_BRANDS,
  PRODUCT_CATEGORY_GROUPS,
  SAMPLE_PRODUCTS,
  STORE_CATEGORIES,
} from '@/data/catalog';
import { mapPublishedProductToCatalogItem } from '@/data/liveCatalogMapper';
import { useDocumentTitle } from '@/hooks';
import { isSupabaseConfigured, productService } from '@/services';
import type {
  BrandSlug,
  CategorySlug,
  MainCategory,
  ProductCategory,
  SampleProduct,
} from '@/types';

type PriceRangeKey = 'all' | 'under-2000' | '2000-3500' | 'over-3500';
type SortOption = 'newest' | 'price-asc' | 'price-desc';

const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'One Size'] as const;

function parseMainCategory(value: string | null): MainCategory {
  if (value === 'Women' || value === 'Men' || value === 'Unisex') {
    return value;
  }
  return 'All';
}

function parseProductCategory(value: string | null): ProductCategory | 'all' {
  const allProductCategories = PRODUCT_CATEGORY_GROUPS.flatMap((group) => group.items);
  return allProductCategories.includes(value as ProductCategory)
    ? (value as ProductCategory)
    : 'all';
}

function matchesNonCategoryFilters(
  product: SampleProduct,
  selectedCategory: CategorySlug | 'all',
  selectedBrand: string,
  selectedPrice: PriceRangeKey,
  selectedSize: string,
  query: string,
): boolean {
  if (selectedCategory !== 'all' && product.categorySlug !== selectedCategory) {
    return false;
  }
  if (selectedBrand !== 'all' && product.brandSlug !== selectedBrand) {
    return false;
  }
  if (selectedSize !== 'all' && !product.sizes.includes(selectedSize)) {
    return false;
  }
  if (selectedPrice === 'under-2000' && product.priceInr >= 2000) {
    return false;
  }
  if (
    selectedPrice === '2000-3500' &&
    (product.priceInr < 2000 || product.priceInr > 3500)
  ) {
    return false;
  }
  if (selectedPrice === 'over-3500' && product.priceInr <= 3500) {
    return false;
  }
  if (query) {
    const haystack =
      `${product.title} ${product.brandName} ${product.materialSummary} ${product.circularityTag} ${product.categoryName} ${product.mainCategory} ${product.productCategory}`.toLowerCase();
    if (!haystack.includes(query)) {
      return false;
    }
  }
  return true;
}

export function ShopPage() {
  useDocumentTitle('Shop All');
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get('category') as CategorySlug | null;
  const initialBrand = searchParams.get('brand') as BrandSlug | null;
  const initialMain = parseMainCategory(searchParams.get('main'));
  const initialProductType = parseProductCategory(searchParams.get('type'));
  const initialQuery = searchParams.get('q') ?? '';

  const [selectedMainCategory, setSelectedMainCategory] = useState<MainCategory>(initialMain);
  const [selectedProductCategory, setSelectedProductCategory] = useState<ProductCategory | 'all'>(
    initialProductType,
  );
  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | 'all'>(
    STORE_CATEGORIES.some((c) => c.slug === initialCategory) ? initialCategory! : 'all',
  );
  const [selectedBrand, setSelectedBrand] = useState<string>(
    initialBrand ?? 'all',
  );
  const [selectedPrice, setSelectedPrice] = useState<PriceRangeKey>('all');
  const [selectedSize, setSelectedSize] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [quickViewProduct, setQuickViewProduct] = useState<SampleProduct | null>(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [liveCatalogItems, setLiveCatalogItems] = useState<SampleProduct[]>([]);
  const [isLoadingLive, setIsLoadingLive] = useState(isSupabaseConfigured());

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setIsLoadingLive(false);
      return;
    }

    void productService
      .listPublicPublishedProducts()
      .then((records) => {
        setLiveCatalogItems(
          records.map((rec, idx) => mapPublishedProductToCatalogItem(rec, records.length - idx)),
        );
      })
      .catch(() => setLiveCatalogItems([]))
      .finally(() => setIsLoadingLive(false));
  }, []);

  const isLiveCatalogActive = liveCatalogItems.length > 0;
  const catalogItems = isLiveCatalogActive ? liveCatalogItems : SAMPLE_PRODUCTS;

  const availableBrandOptions = useMemo(() => {
    if (!isLiveCatalogActive) {
      return PARTNER_BRANDS.map((b) => ({ slug: b.slug as string, name: b.name }));
    }
    const map = new Map<string, string>();
    for (const item of catalogItems) {
      if (!map.has(item.brandSlug)) {
        map.set(item.brandSlug, item.brandName);
      }
    }
    return Array.from(map.entries()).map(([slug, name]) => ({ slug, name }));
  }, [catalogItems, isLiveCatalogActive]);

  // Sync URL query params if the user navigates to /shop or /shop?category=... via header/cards
  useEffect(() => {
    const nextCategory = searchParams.get('category') as CategorySlug | null;
    const nextBrand = searchParams.get('brand') as BrandSlug | null;
    const nextMain = parseMainCategory(searchParams.get('main'));
    const nextProductType = parseProductCategory(searchParams.get('type'));
    const nextQuery = searchParams.get('q');

    setSelectedMainCategory(nextMain);
    setSelectedProductCategory(nextProductType);
    setSelectedCategory(
      STORE_CATEGORIES.some((c) => c.slug === nextCategory) ? nextCategory! : 'all',
    );
    setSelectedBrand(nextBrand ?? 'all');
    if (nextQuery !== null) {
      setSearchQuery(nextQuery);
    }
  }, [searchParams]);

  const queryNormalized = searchQuery.trim().toLowerCase();

  const mainCategoryCounts = useMemo(() => {
    const counts: Record<MainCategory, number> = {
      All: 0,
      Women: 0,
      Men: 0,
      Unisex: 0,
    };

    for (const product of catalogItems) {
      if (
        !matchesNonCategoryFilters(
          product,
          selectedCategory,
          selectedBrand,
          selectedPrice,
          selectedSize,
          queryNormalized,
        )
      ) {
        continue;
      }
      if (
        selectedProductCategory !== 'all' &&
        product.productCategory !== selectedProductCategory
      ) {
        continue;
      }
      counts.All += 1;
      counts[product.mainCategory] += 1;
    }

    return counts;
  }, [
    catalogItems,
    queryNormalized,
    selectedBrand,
    selectedCategory,
    selectedPrice,
    selectedProductCategory,
    selectedSize,
  ]);

  const productCategoryCounts = useMemo(() => {
    const counts = new Map<ProductCategory, number>();
    for (const group of PRODUCT_CATEGORY_GROUPS) {
      for (const item of group.items) {
        counts.set(item, 0);
      }
    }

    for (const product of catalogItems) {
      if (
        !matchesNonCategoryFilters(
          product,
          selectedCategory,
          selectedBrand,
          selectedPrice,
          selectedSize,
          queryNormalized,
        )
      ) {
        continue;
      }
      if (selectedMainCategory !== 'All' && product.mainCategory !== selectedMainCategory) {
        continue;
      }
      counts.set(product.productCategory, (counts.get(product.productCategory) ?? 0) + 1);
    }

    return counts;
  }, [
    catalogItems,
    queryNormalized,
    selectedBrand,
    selectedCategory,
    selectedMainCategory,
    selectedPrice,
    selectedSize,
  ]);

  const filteredProducts = useMemo(() => {
    const list = catalogItems.filter((product) => {
      if (selectedMainCategory !== 'All' && product.mainCategory !== selectedMainCategory) {
        return false;
      }
      if (
        selectedProductCategory !== 'all' &&
        product.productCategory !== selectedProductCategory
      ) {
        return false;
      }
      return matchesNonCategoryFilters(
        product,
        selectedCategory,
        selectedBrand,
        selectedPrice,
        selectedSize,
        queryNormalized,
      );
    });

    const sorted = [...list];
    if (sortBy === 'newest') {
      sorted.sort((a, b) => b.createdAtOrder - a.createdAtOrder);
    } else if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.priceInr - b.priceInr);
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.priceInr - a.priceInr);
    }

    return sorted;
  }, [
    catalogItems,
    queryNormalized,
    selectedBrand,
    selectedCategory,
    selectedMainCategory,
    selectedPrice,
    selectedProductCategory,
    selectedSize,
    sortBy,
  ]);

  const hasActiveFilters =
    selectedMainCategory !== 'All' ||
    selectedProductCategory !== 'all' ||
    selectedCategory !== 'all' ||
    selectedBrand !== 'all' ||
    selectedPrice !== 'all' ||
    selectedSize !== 'all' ||
    searchQuery.trim().length > 0;

  const activeCategorySummary = useMemo(() => {
    const parts: string[] = [];
    if (selectedMainCategory !== 'All') {
      parts.push(selectedMainCategory);
    }
    if (selectedProductCategory !== 'all') {
      parts.push(selectedProductCategory);
    }
    if (selectedCategory !== 'all') {
      const storeCat = STORE_CATEGORIES.find((c) => c.slug === selectedCategory);
      if (storeCat) {
        parts.push(storeCat.name);
      }
    }
    return parts.length > 0 ? parts.join(' / ') : 'All';
  }, [selectedCategory, selectedMainCategory, selectedProductCategory]);

  function clearFilters() {
    setSelectedMainCategory('All');
    setSelectedProductCategory('all');
    setSelectedCategory('all');
    setSelectedBrand('all');
    setSelectedPrice('all');
    setSelectedSize('all');
    setSearchQuery('');
    setSortBy('newest');
    setSearchParams({});
  }

  return (
    <PageContainer className="py-12 sm:py-16 lg:py-20">
      <div className="border-b border-stone-border pb-8">
        <Badge tone={isLiveCatalogActive ? 'forest' : 'sand'} className="mb-3">
          {isLiveCatalogActive
            ? 'Verified Brand Catalog · Approved Listings'
            : 'Curated Edit · Illustrative Demo Catalog'}
        </Badge>
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Show All"
          title="The Circular Wardrobe"
          description="Browse conscious garments and agri-waste accessories. Navigate by main department, garment type, partner house, or size."
        />
        {!isLiveCatalogActive && (
          <AlertBanner
            tone="info"
            className="mt-6"
            title="Sample Catalog Preview"
            description="Items below use clearly marked illustrative demo data for filtering, currency switching, quick-view, and bag preview until approved brand products are published."
          />
        )}
      </div>

      {/* Organized Category Navigation Area */}
      <section
        aria-label="Shop category navigation"
        className="mt-8 border border-stone-border bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 border-b border-stone-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
              Main Categories
            </p>
            <div
              role="group"
              aria-label="Main categories"
              className="mt-2.5 flex flex-wrap gap-2"
            >
              {MAIN_CATEGORIES.map((mainCat) => {
                const isActive = selectedMainCategory === mainCat;
                return (
                  <button
                    key={mainCat}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedMainCategory(mainCat)}
                    className={`inline-flex min-h-[2.375rem] items-center gap-2 border px-4 font-sans text-xs font-medium uppercase tracking-wideLabel transition-colors ${
                      isActive
                        ? 'border-forest bg-forest text-alabaster'
                        : 'border-stone-border bg-alabaster text-forest hover:border-forest'
                    }`}
                  >
                    <span>{mainCat}</span>
                    <span
                      className={`tabular-nums ${
                        isActive ? 'text-alabaster/80' : 'text-stone-muted'
                      }`}
                    >
                      ({mainCategoryCounts[mainCat]})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="font-sans text-xs text-stone-muted">
              Active category:{' '}
              <strong className="font-semibold text-forest">{activeCategorySummary}</strong>
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 border border-stone-border bg-alabaster px-3 py-1.5 font-sans text-xs font-medium text-terracotta transition-colors hover:border-terracotta"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear filters
              </button>
            )}
          </div>
        </div>

        <div className="pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-forest">
              Product Categories
            </p>
            {selectedProductCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedProductCategory('all')}
                className="font-sans text-xs font-medium text-terracotta underline-offset-4 hover:underline"
              >
                Show All Product Types
              </button>
            )}
          </div>

          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PRODUCT_CATEGORY_GROUPS.map((group) => (
              <div
                key={group.label}
                className="border-t border-stone-border/70 pt-2.5 sm:border-t-0 sm:border-l sm:pl-4 sm:pt-0 first:border-l-0 first:pl-0"
              >
                <p className="font-sans text-[0.65rem] font-semibold uppercase tracking-editorial text-stone-muted">
                  {group.label}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {group.items.map((prodCat) => {
                    const isSelected = selectedProductCategory === prodCat;
                    const count = productCategoryCounts.get(prodCat) ?? 0;
                    return (
                      <button
                        key={prodCat}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() =>
                          setSelectedProductCategory((prev) => (prev === prodCat ? 'all' : prodCat))
                        }
                        className={`inline-flex min-h-[2rem] items-center gap-1.5 border px-2.5 py-1 font-sans text-xs transition-colors ${
                          isSelected
                            ? 'border-forest bg-forest text-alabaster'
                            : 'border-stone-border bg-alabaster text-forest hover:border-forest'
                        }`}
                      >
                        <span>{prodCat}</span>
                        <span
                          className={`text-[0.6875rem] tabular-nums ${
                            isSelected ? 'text-alabaster/80' : 'text-stone-muted'
                          }`}
                        >
                          ({count})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Top Search & Sort Toolbar */}
      <div className="mt-6 flex flex-col gap-4 border-b border-stone-border pb-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[16rem] flex-1 sm:max-w-sm">
            <label htmlFor="shop-search-input" className="sr-only">
              Search products
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-muted"
              aria-hidden="true"
            />
            <input
              id="shop-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search fabrics, silhouettes, brands..."
              className="min-h-[2.75rem] w-full border border-stone-border bg-surface pl-10 pr-4 font-sans text-sm text-forest placeholder:text-stone-subtle focus:border-forest focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            aria-expanded={showMobileFilters}
            className="inline-flex min-h-[2.75rem] items-center gap-2 border border-stone-border bg-surface px-4 font-sans text-xs font-medium uppercase tracking-wideLabel text-forest lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Filters</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="font-sans text-xs uppercase tracking-wideLabel text-stone-muted">
            Showing <strong className="text-forest">{filteredProducts.length}</strong> of{' '}
            {catalogItems.length} {isLiveCatalogActive ? 'published pieces' : 'demo pieces'}
          </p>

          <div className="flex items-center gap-2">
            <label
              htmlFor="shop-sort-select"
              className="font-sans text-xs uppercase tracking-wideLabel text-stone-muted"
            >
              Sort
            </label>
            <select
              id="shop-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="min-h-[2.5rem] border border-stone-border bg-surface px-3 font-sans text-xs text-forest focus:border-forest focus:outline-none"
            >
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Filters + Product Grid */}
      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        <aside
          aria-label="Catalog filters"
          className={`${showMobileFilters ? 'block' : 'hidden'} space-y-7 border border-stone-border bg-surface p-6 lg:col-span-3 lg:block lg:self-start`}
        >
          <div className="flex items-center justify-between border-b border-stone-border pb-3">
            <h2 className="font-serif text-xl font-medium text-forest">Refine</h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 font-sans text-xs font-medium text-terracotta hover:underline"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear all
              </button>
            )}
          </div>

          {/* Curated Collection Filter */}
          <fieldset className="space-y-2.5">
            <legend className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-forest">
              Curated Edits
            </legend>
            <div className="space-y-1.5 pt-1">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-stone-muted hover:text-forest">
                <input
                  type="radio"
                  name="category-filter"
                  checked={selectedCategory === 'all'}
                  onChange={() => setSelectedCategory('all')}
                  className="accent-forest"
                />
                <span>All Edits</span>
              </label>
              {STORE_CATEGORIES.map((cat) => (
                <label
                  key={cat.slug}
                  className="flex cursor-pointer items-center gap-2.5 text-sm text-stone-muted hover:text-forest"
                >
                  <input
                    type="radio"
                    name="category-filter"
                    checked={selectedCategory === cat.slug}
                    onChange={() => setSelectedCategory(cat.slug)}
                    className="accent-forest"
                  />
                  <span>{cat.name}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Brand Filter */}
          <fieldset className="space-y-2.5 border-t border-stone-border pt-5">
            <legend className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-forest">
              Brand
            </legend>
            <div className="space-y-1.5 pt-1">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-stone-muted hover:text-forest">
                <input
                  type="radio"
                  name="brand-filter"
                  checked={selectedBrand === 'all'}
                  onChange={() => setSelectedBrand('all')}
                  className="accent-forest"
                />
                <span>All Brands</span>
              </label>
              {availableBrandOptions.map((brand) => (
                <label
                  key={brand.slug}
                  className="flex cursor-pointer items-center gap-2.5 text-sm text-stone-muted hover:text-forest"
                >
                  <input
                    type="radio"
                    name="brand-filter"
                    checked={selectedBrand === brand.slug}
                    onChange={() => setSelectedBrand(brand.slug)}
                    className="accent-forest"
                  />
                  <span>{brand.name}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Price Range Filter */}
          <fieldset className="space-y-2.5 border-t border-stone-border pt-5">
            <legend className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-forest">
              Price Range (INR)
            </legend>
            <div className="space-y-1.5 pt-1">
              {[
                { key: 'all', label: 'All Prices' },
                { key: 'under-2000', label: 'Under ₹2,000' },
                { key: '2000-3500', label: '₹2,000 – ₹3,500' },
                { key: 'over-3500', label: 'Over ₹3,500' },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className="flex cursor-pointer items-center gap-2.5 text-sm text-stone-muted hover:text-forest"
                >
                  <input
                    type="radio"
                    name="price-filter"
                    checked={selectedPrice === opt.key}
                    onChange={() => setSelectedPrice(opt.key as PriceRangeKey)}
                    className="accent-forest"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Size Filter */}
          <div className="space-y-3 border-t border-stone-border pt-5">
            <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-forest">
              Size
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={selectedSize === 'all'}
                onClick={() => setSelectedSize('all')}
                className={`min-h-[2.25rem] border px-3 font-sans text-xs ${
                  selectedSize === 'all'
                    ? 'border-forest bg-forest text-alabaster'
                    : 'border-stone-border bg-alabaster text-forest hover:border-forest'
                }`}
              >
                All
              </button>
              {ALL_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-pressed={selectedSize === size}
                  onClick={() => setSelectedSize(size)}
                  className={`min-h-[2.25rem] border px-3 font-sans text-xs ${
                    selectedSize === size
                      ? 'border-forest bg-forest text-alabaster'
                      : 'border-stone-border bg-alabaster text-forest hover:border-forest'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {hasActiveFilters && (
            <Button type="button" variant="secondary" className="w-full" onClick={clearFilters}>
              Clear All Filters
            </Button>
          )}
        </aside>

        <div className="lg:col-span-9">
          {isLoadingLive ? (
            <div className="border border-stone-border bg-surface p-10 text-center font-sans text-sm text-stone-muted">
              Loading approved OriginArc catalog...
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              eyebrow="No Matches"
              title="No garments match your selected filters"
              description="This category or filter combination currently has no matching pieces. Clear filters to return to all products."
              action={
                <Button type="button" variant="primary" onClick={clearFilters}>
                  Clear Filters
                </Button>
              }
            />
          )}
        </div>
      </div>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </PageContainer>
  );
}
