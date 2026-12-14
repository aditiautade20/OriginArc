import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Heart, ShoppingBag } from 'lucide-react';
import {
  Badge,
  Button,
  ButtonLink,
  EditorialImage,
  SectionHeading,
} from '@/components/common';
import { ProductCard } from '@/components/cards';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { PageContainer } from '@/components/layout';
import { QuickViewModal } from '@/components/modals';
import { ROUTES } from '@/constants';
import { SAMPLE_PRODUCTS } from '@/data/catalog';
import { mapPublishedProductToCatalogItem } from '@/data/liveCatalogMapper';
import { useCart, useCurrency, useDocumentTitle, useWishlist } from '@/hooks';
import { isSupabaseConfigured, productService } from '@/services';
import type { SampleProduct } from '@/types';
import { cn, formatTitleCase } from '@/utils';

export function ProductDetailPage() {
  const { slug = 'garment' } = useParams();
  const { formatPrice } = useCurrency();
  const { addItem } = useCart();
  const { isSaved, toggleWishlist } = useWishlist();

  const demoMatch = SAMPLE_PRODUCTS.find((item) => item.slug === slug);
  const [liveProduct, setLiveProduct] = useState<SampleProduct | null>(null);
  const [isLoadingLive, setIsLoadingLive] = useState(
    !demoMatch && isSupabaseConfigured(),
  );
  const [selectedGalleryIndex, setSelectedGalleryIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<SampleProduct | null>(null);

  useEffect(() => {
    setSelectedGalleryIndex(0);
    setSelectedSize(null);
    if (demoMatch || !isSupabaseConfigured()) {
      setLiveProduct(null);
      setIsLoadingLive(false);
      return;
    }

    setIsLoadingLive(true);
    void productService
      .getPublicPublishedProductBySlug(slug)
      .then((rec) =>
        setLiveProduct(rec ? mapPublishedProductToCatalogItem(rec) : null),
      )
      .catch(() => setLiveProduct(null))
      .finally(() => setIsLoadingLive(false));
  }, [demoMatch, slug]);

  const product = demoMatch ?? liveProduct ?? undefined;

  useDocumentTitle(product ? product.title : formatTitleCase(slug));

  if (isLoadingLive) {
    return (
      <PageContainer className="py-14 sm:py-20">
        <p className="font-sans text-sm text-stone-muted">Loading garment details...</p>
      </PageContainer>
    );
  }

  if (!product) {
    return (
      <PageContainer className="py-14 sm:py-20">
        <div className="mb-6">
          <Link
            to={ROUTES.public.shop}
            className="font-sans text-xs uppercase tracking-wideLabel text-stone-muted hover:text-forest"
          >
            &larr; Back to Shop All
          </Link>
        </div>
        <EmptyState
          eyebrow="Catalog Route"
          title={`Product "${formatTitleCase(slug)}" is not in the demo edit`}
          description="Browse Shop All to inspect our eight illustrative sample garments with full image galleries and INR pricing."
          action={
            <ButtonLink to={ROUTES.public.shop} variant="primary">
              Browse Shop All
            </ButtonLink>
          }
        />
      </PageContainer>
    );
  }

  const gallery = product.gallery.length > 0
    ? product.gallery
    : [{ src: product.image, alt: product.imageAlt }];
  const activeImage = gallery[selectedGalleryIndex] ?? gallery[0];
  const activeSize =
    selectedSize && product.sizes.includes(selectedSize)
      ? selectedSize
      : product.sizes[0] ?? 'One Size';

  const relatedProducts = SAMPLE_PRODUCTS.filter((item) => item.id !== product.id).slice(0, 3);

  return (
    <>
      <PageContainer className="py-12 sm:py-16 lg:py-20">
        <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 font-sans text-xs uppercase tracking-wideLabel text-stone-muted">
          <Link to={ROUTES.public.shop} className="hover:text-forest">
            Shop All
          </Link>
          <span aria-hidden="true">/</span>
          <Link to={`/brands/${product.brandSlug}`} className="hover:text-forest">
            {product.brandName}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="truncate text-forest">{product.title}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left: Product Image Gallery */}
          <div className="space-y-4 lg:col-span-7">
            <div className="aspect-[3/4] overflow-hidden border border-stone-border bg-sand/40">
              <EditorialImage
                src={activeImage.src}
                alt={activeImage.alt}
                fallbackLabel={product.brandName}
              />
            </div>

            {gallery.length > 1 && (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4" role="group" aria-label="Product gallery thumbnails">
                {gallery.map((media, index) => {
                  const isActive = index === selectedGalleryIndex;
                  return (
                    <button
                      key={media.src + index}
                      type="button"
                      onClick={() => setSelectedGalleryIndex(index)}
                      aria-label={`View image ${index + 1} of ${gallery.length}`}
                      aria-pressed={isActive}
                      className={cn(
                        'aspect-[3/4] overflow-hidden border transition-all',
                        isActive
                          ? 'border-2 border-terracotta'
                          : 'border-stone-border opacity-75 hover:opacity-100',
                      )}
                    >
                      <EditorialImage
                        src={media.src}
                        alt={media.alt}
                        fallbackLabel={`View ${index + 1}`}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Product Specifications & Actions */}
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-3 border-b border-stone-border pb-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="terracotta">{product.circularityTag}</Badge>
                <Badge tone={product.isDemoData ? 'sand' : 'forest'}>
                  {product.isDemoData ? 'Illustrative Demo Sample' : 'Approved Partner Product'}
                </Badge>
                {product.stockStatus && (
                  <Badge tone={product.stockStatus === 'Out of Stock' ? 'warning' : 'neutral'}>
                    {product.stockStatus}
                  </Badge>
                )}
              </div>

              <Link
                to={`/brands/${product.brandSlug}`}
                className="inline-block font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta hover:underline"
              >
                {product.brandName}
              </Link>

              <h1
                id="main-content"
                tabIndex={-1}
                className="font-serif text-4xl font-medium leading-tight text-forest sm:text-5xl"
              >
                {product.title}
              </h1>

              <p className="font-sans text-2xl font-medium text-forest tabular-nums">
                {formatPrice(product.priceInr)}
                {product.originalPriceInr && product.originalPriceInr > product.priceInr && (
                  <span className="ml-3 text-base text-stone-subtle line-through">
                    {formatPrice(product.originalPriceInr)}
                  </span>
                )}
              </p>
              <p className="font-sans text-xs text-stone-subtle">
                {product.isDemoData
                  ? 'Inclusive of illustrative INR pricing preview (en-IN)'
                  : product.taxInfo || 'Inclusive of applicable taxes (INR)'}
              </p>
            </div>

            <div className="space-y-4">
              {product.detailedDescription && (
                <p className="font-sans text-sm leading-relaxed text-forest">
                  {product.detailedDescription}
                </p>
              )}

              <div>
                <h2 className="font-sans text-xs font-semibold uppercase tracking-editorial text-forest">
                  Material Composition
                </h2>
                <p className="mt-1.5 font-sans text-sm leading-relaxed text-stone-muted">
                  {product.materialSummary}
                </p>
              </div>

              <div className="border-l-2 border-terracotta/50 pl-3.5 text-xs leading-relaxed text-stone-muted">
                {product.provenanceNote}
              </div>

              {!product.isDemoData && (
                <dl className="grid gap-3 border-t border-stone-border pt-4 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="uppercase tracking-wideLabel text-stone-muted">Category</dt>
                    <dd className="mt-0.5 text-forest">
                      {product.mainCategory} · {product.productCategory}
                    </dd>
                  </div>
                  {product.countryOfOrigin && (
                    <div>
                      <dt className="uppercase tracking-wideLabel text-stone-muted">Origin</dt>
                      <dd className="mt-0.5 text-forest">{product.countryOfOrigin}</dd>
                    </div>
                  )}
                  {product.careInstructions && (
                    <div>
                      <dt className="uppercase tracking-wideLabel text-stone-muted">Care</dt>
                      <dd className="mt-0.5 text-forest">{product.careInstructions}</dd>
                    </div>
                  )}
                  {product.dispatchTime && (
                    <div>
                      <dt className="uppercase tracking-wideLabel text-stone-muted">Dispatch</dt>
                      <dd className="mt-0.5 text-forest">{product.dispatchTime}</dd>
                    </div>
                  )}
                </dl>
              )}
            </div>

            <div>
              <p className="font-sans text-xs font-medium uppercase tracking-wideLabel text-forest">
                Select Size
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Select size">
                {product.sizes.map((size) => {
                  const isActive = size === activeSize;
                  return (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedSize(size)}
                      className={cn(
                        'min-h-[2.75rem] min-w-[3.25rem] border px-3.5 font-sans text-xs font-medium transition-colors',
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

            <div className="space-y-3 pt-2">
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  className="flex-1"
                  onClick={() => addItem(product, activeSize)}
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  Add to Shopping Bag ({activeSize})
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  aria-label={isSaved(product.slug) ? 'Remove from wishlist' : 'Save to wishlist'}
                  aria-pressed={isSaved(product.slug)}
                  onClick={() => void toggleWishlist(product.slug)}
                  className="px-4"
                >
                  <Heart
                    className={cn(
                      'h-4 w-4',
                      isSaved(product.slug) && 'fill-terracotta text-terracotta',
                    )}
                    aria-hidden="true"
                  />
                </Button>
              </div>
              <ButtonLink
                to={`/brands/${product.brandSlug}`}
                variant="secondary"
                className="w-full"
              >
                Discover {product.brandName}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
            </div>

            {product.isDemoData && (
              <AlertBanner
                tone="info"
                title="Demo Catalog Disclaimer"
                description="This product page previews OriginArc's gallery, INR pricing, and circularity layout using sample data. Live SKUs and checkout connect in subsequent steps."
              />
            )}
          </div>
        </div>

        {/* Related Sample Pieces */}
        <section className="mt-20 border-t border-stone-border pt-14">
          <SectionHeading
            eyebrow="Continue Exploring"
            title="More From The Conscious Edit"
            actions={
              <ButtonLink to={ROUTES.public.shop} variant="secondary">
                Shop All
              </ButtonLink>
            }
          />
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        </section>
      </PageContainer>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </>
  );
}

export function NotFoundPage() {
  useDocumentTitle('Page Not Found');

  return (
    <PageContainer size="narrow" className="py-20 text-center">
      <p className="font-sans text-xs font-medium uppercase tracking-editorial text-terracotta">
        404 &middot; Route Not Found
      </p>
      <h1 id="main-content" tabIndex={-1} className="mt-3 font-serif text-4xl text-forest sm:text-5xl">
        This page could not be found.
      </h1>
      <p className="mx-auto mt-4 max-w-md font-sans text-sm text-stone-muted">
        The editorial route you requested does not exist or is reserved for a protected portal.
      </p>
      <div className="mt-8 flex justify-center gap-4">
        <ButtonLink to={ROUTES.public.home} variant="primary">
          Return Home
        </ButtonLink>
        <ButtonLink to={ROUTES.public.shop} variant="secondary">
          Explore Shop All
        </ButtonLink>
      </div>
    </PageContainer>
  );
}
