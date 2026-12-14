import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Badge, ButtonLink, EditorialImage, SectionHeading } from '@/components/common';
import { BrandCard, ProductCard } from '@/components/cards';
import { EmptyState } from '@/components/feedback';
import { PageContainer } from '@/components/layout';
import { QuickViewModal } from '@/components/modals';
import { ROUTES } from '@/constants';
import { PARTNER_BRANDS, SAMPLE_PRODUCTS } from '@/data/catalog';
import { mapPublishedProductToCatalogItem } from '@/data/liveCatalogMapper';
import { useDocumentTitle } from '@/hooks';
import { brandService, isSupabaseConfigured, productService } from '@/services';
import type { BrandRow, SampleProduct } from '@/types';

export function BrandsPage() {
  useDocumentTitle('Brands Directory');

  return (
    <PageContainer className="py-14 sm:py-20">
      <div className="border-b border-stone-border pb-8">
        <Badge tone="sand" className="mb-4">
          Verified &amp; Founding Houses
        </Badge>
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Partner Directory"
          title="Curated Sustainable Brands"
          description="Independent labels invited to OriginArc for their commitment to artisanal craft, natural fibres, and circular textile design."
        />
      </div>

      <div className="mt-12 grid gap-8 md:grid-cols-3">
        {PARTNER_BRANDS.map((brand) => (
          <BrandCard key={brand.slug} brand={brand} />
        ))}
      </div>

      <div className="mt-16 border border-stone-border bg-sand/55 p-8 sm:p-10 lg:flex lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <p className="font-sans text-xs font-medium uppercase tracking-editorial text-terracotta">
            Brand Onboarding
          </p>
          <h2 className="mt-2 font-serif text-3xl text-forest">
            Are you crafting circular or agri-waste fashion?
          </h2>
          <p className="mt-2 font-sans text-sm text-stone-muted">
            Prospective brands apply through OriginArc&apos;s vetting queue prior to catalog
            publication.
          </p>
        </div>
        <div className="mt-6 lg:mt-0">
          <ButtonLink to={ROUTES.public.becomeAPartner} variant="primary">
            Become a Brand Partner
          </ButtonLink>
        </div>
      </div>
    </PageContainer>
  );
}

export function BrandDetailPage() {
  const { slug = '' } = useParams();
  const [quickViewProduct, setQuickViewProduct] = useState<SampleProduct | null>(null);

  const staticBrand = PARTNER_BRANDS.find((item) => item.slug === slug);
  const [dbBrand, setDbBrand] = useState<(BrandRow & {
    description?: string | null;
    materials_summary?: string | null;
    sustainability_summary?: string | null;
    city?: string | null;
  }) | null>(null);
  const [liveBrandProducts, setLiveBrandProducts] = useState<SampleProduct[]>([]);
  const [isLoadingLive, setIsLoadingLive] = useState(
    !staticBrand && isSupabaseConfigured(),
  );

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setIsLoadingLive(false);
      return;
    }

    if (!staticBrand && slug) {
      setIsLoadingLive(true);
      void brandService
        .getApprovedBrandBySlug(slug)
        .then((row) => setDbBrand(row))
        .catch(() => setDbBrand(null))
        .finally(() => setIsLoadingLive(false));
    }

    if (slug) {
      void productService
        .listPublicPublishedProducts()
        .then((all) => {
          const matching = all
            .filter((p) => p.brandSlug === slug)
            .map((rec, idx) => mapPublishedProductToCatalogItem(rec, all.length - idx));
          setLiveBrandProducts(matching);
        })
        .catch(() => setLiveBrandProducts([]));
    }
  }, [slug, staticBrand]);

  const brand =
    staticBrand ??
    (dbBrand
      ? {
          slug: dbBrand.slug,
          name: dbBrand.name,
          originCountry: dbBrand.origin_country ?? 'India',
          originNote: [dbBrand.city, dbBrand.origin_country].filter(Boolean).join(', ') || 'Verified Partner Brand',
          shortDescription:
            dbBrand.description ??
            dbBrand.story ??
            'Approved sustainable fashion partner on OriginArc.',
          story:
            dbBrand.description ??
            dbBrand.story ??
            'Approved through OriginArc brand partner vetting.',
          philosophy:
            dbBrand.tagline ??
            'Circular material stewardship and accountable artisanal production.',
          materialsAndCraft:
            dbBrand.materials_summary ?? 'Natural, organic, or agri-waste textiles.',
          sustainabilityNote:
            dbBrand.sustainability_summary ??
            'Verified partner disclosures submitted during OriginArc onboarding.',
          highlights: [
            'Approved Brand Partner',
            'Owner-Verified Catalog',
            'Responsible Material Sourcing',
            'Transparent End-of-Life Focus',
          ],
          heroImage: dbBrand.logo_url ?? '',
          heroImageAlt: `${dbBrand.name} editorial visual`,
        }
      : undefined);

  useDocumentTitle(brand ? brand.name : 'Brand Profile');

  if (isLoadingLive) {
    return (
      <PageContainer size="narrow" className="py-20">
        <p className="font-sans text-sm text-stone-muted">Loading brand profile...</p>
      </PageContainer>
    );
  }

  if (!brand) {
    return (
      <PageContainer size="narrow" className="py-20">
        <EmptyState
          eyebrow="Partner Directory"
          title="Brand profile not found"
          description="Explore BANANA labs, CALIDA, or Wellicious in our curated partner directory."
          action={
            <ButtonLink to={ROUTES.public.brands} variant="primary">
              View All Brands
            </ButtonLink>
          }
        />
      </PageContainer>
    );
  }

  const featuredSamples =
    liveBrandProducts.length > 0
      ? liveBrandProducts
      : SAMPLE_PRODUCTS.filter((p) => p.brandSlug === brand.slug);

  return (
    <>
      {/* Editorial Hero */}
      <section className="border-b border-stone-border bg-alabaster py-12 sm:py-16 lg:py-20">
        <PageContainer>
          <div className="mb-8">
            <Link
              to={ROUTES.public.brands}
              className="font-sans text-xs font-medium uppercase tracking-wideLabel text-stone-muted hover:text-forest"
            >
              &larr; All Partner Brands
            </Link>
          </div>

          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <Badge tone="sand">{brand.originNote}</Badge>
              <h1
                id="main-content"
                tabIndex={-1}
                className="mt-4 font-serif text-5xl font-medium tracking-tight text-forest sm:text-6xl"
              >
                {brand.name}
              </h1>
              <p className="mt-5 font-sans text-base leading-relaxed text-stone-muted sm:text-lg">
                {brand.shortDescription}
              </p>

              <ul className="mt-7 grid gap-2.5 border-y border-stone-border py-5 sm:grid-cols-2">
                {brand.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-center gap-2.5 font-sans text-sm text-forest">
                    <span className="h-1.5 w-1.5 shrink-0 bg-terracotta" aria-hidden="true" />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap gap-4">
                <ButtonLink to={`${ROUTES.public.shop}?brand=${brand.slug}`} variant="primary">
                  Shop {brand.name}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
                <ButtonLink to={ROUTES.public.materialLab} variant="secondary">
                  Explore Material Lab
                </ButtonLink>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[3/4] max-h-[40rem] overflow-hidden border border-stone-border bg-sand/40">
                <EditorialImage
                  src={brand.heroImage}
                  alt={brand.heroImageAlt}
                  fallbackLabel={brand.name}
                />
              </div>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Story, Philosophy, Materials, Sustainability */}
      <section className="border-b border-stone-border bg-surface py-16 sm:py-20">
        <PageContainer>
          <div className="grid gap-8 md:grid-cols-2">
            <article className="border border-stone-border bg-alabaster p-7">
              <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                Brand Story
              </p>
              <h2 className="mt-3 font-serif text-3xl text-forest">Heritage &amp; Direction</h2>
              <p className="mt-3 font-sans text-sm leading-relaxed text-stone-muted">
                {brand.story}
              </p>
            </article>

            <article className="border border-stone-border bg-alabaster p-7">
              <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                Design Philosophy
              </p>
              <h2 className="mt-3 font-serif text-3xl text-forest">Mindful Longevity</h2>
              <p className="mt-3 font-sans text-sm leading-relaxed text-stone-muted">
                {brand.philosophy}
              </p>
            </article>

            <article className="border border-stone-border bg-alabaster p-7">
              <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                Materials &amp; Craftsmanship
              </p>
              <h2 className="mt-3 font-serif text-3xl text-forest">Fibres &amp; Construction</h2>
              <p className="mt-3 font-sans text-sm leading-relaxed text-stone-muted">
                {brand.materialsAndCraft}
              </p>
            </article>

            <article className="border border-stone-border bg-alabaster p-7">
              <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                Sustainability Information
              </p>
              <h2 className="mt-3 font-serif text-3xl text-forest">Verification Scope</h2>
              <p className="mt-3 font-sans text-sm leading-relaxed text-stone-muted">
                {brand.sustainabilityNote}
              </p>
            </article>
          </div>
        </PageContainer>
      </section>

      {/* Featured Sample Products */}
      <section className="bg-alabaster py-16 sm:py-20">
        <PageContainer>
          <SectionHeading
            eyebrow="Illustrative Catalog Preview"
            title={`Sample Pieces Attributed to ${brand.name}`}
            description="Demo catalog entries previewing how approved brand listings appear once connected to live catalog data."
            actions={
              <ButtonLink to={`${ROUTES.public.shop}?brand=${brand.slug}`} variant="secondary">
                Shop Brand in Catalog
              </ButtonLink>
            }
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredSamples.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        </PageContainer>
      </section>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </>
  );
}
