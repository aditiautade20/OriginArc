import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  Badge,
  ButtonLink,
  Carousel,
  EditorialImage,
  SectionHeading,
} from '@/components/common';
import { CategoryCard, ProductCard } from '@/components/cards';
import { NewsletterForm } from '@/components/forms';
import { PageContainer } from '@/components/layout';
import { QuickViewModal } from '@/components/modals';
import { ROUTES } from '@/constants';
import {
  HERO_MEDIA,
  PARTNER_BRANDS,
  PLATFORM_STANDARDS,
  SAMPLE_PRODUCTS,
  STORE_CATEGORIES,
  WASTE_TO_WARDROBE_STAGES,
} from '@/data/catalog';
import { useDocumentTitle } from '@/hooks';
import { adminService, isSupabaseConfigured } from '@/services';
import type { HomepageSectionRecord, SampleProduct } from '@/types';
import { cn } from '@/utils';

const IMPACT_PILLARS = [
  {
    title: 'Microplastic Reduction',
    badge: 'Fiber Standard',
    description:
      'Prioritizing certified organic cotton, bast fibres, and closed-loop cellulosics over petroleum-derived synthetics to reduce fibre shedding during wear and laundering.',
  },
  {
    title: 'Agricultural Waste Utilization',
    badge: 'Feedstock Focus',
    description:
      'Elevating post-harvest banana pseudostems and pineapple leaf fibres into durable yarns and non-woven textiles—creating value from farm residues.',
  },
  {
    title: 'Traceable Supply Chains',
    badge: 'Verification Track',
    description:
      'Live partner impact counters will populate here once approved brands complete product-level provenance and lifecycle audits on OriginArc.',
  },
] as const;

export function HomePage() {
  useDocumentTitle('Curated Circular Fashion Marketplace');
  const [quickViewProduct, setQuickViewProduct] = useState<SampleProduct | null>(null);
  const [cmsSections, setCmsSections] = useState<HomepageSectionRecord[]>([]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    void adminService
      .listHomepageSections()
      .then(setCmsSections)
      .catch(() => setCmsSections([]));
  }, []);

  const heroSection = useMemo(
    () => cmsSections.find((s) => s.sectionKey === 'hero'),
    [cmsSections],
  );
  const heroContent = (heroSection?.content ?? {}) as Record<string, string | undefined>;
  const heroEnabled = heroSection ? heroSection.isEnabled : true;

  const [bananaLabs, calida, wellicious] = PARTNER_BRANDS;

  return (
    <>
      {/* SECTION 1: HERO */}
      {heroEnabled && (
        <section className="border-b border-stone-border bg-alabaster">
          <PageContainer className="py-12 sm:py-16 lg:py-20">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-6">
                <p className="font-sans text-xs font-medium uppercase tracking-editorial text-terracotta">
                  {heroContent.eyebrow || 'OriginArc · Curated Circular Marketplace'}
                </p>
                <h1
                  id="main-content"
                  tabIndex={-1}
                  className="mt-4 font-serif text-5xl font-medium leading-[1.03] tracking-tight text-forest sm:text-6xl lg:text-[4.25rem]"
                >
                  {heroContent.headline || 'Fashion That Returns to the Earth.'}
                </h1>
                <p className="mt-6 max-w-xl font-sans text-base leading-relaxed text-stone-muted sm:text-lg">
                  {heroContent.subheading ||
                    'Discover verified circular, biodegradable, and agri-waste fashion — curated from pioneers like BANANA labs, CALIDA, and Wellicious.'}
                </p>
                <div className="mt-9 flex flex-wrap items-center gap-4">
                  <ButtonLink to={heroContent.primaryCtaTo || ROUTES.public.shop} variant="primary" size="lg">
                    {heroContent.primaryCtaLabel || 'Explore the Edit'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </ButtonLink>
                  <ButtonLink
                    to={heroContent.secondaryCtaTo || ROUTES.public.materialLab}
                    variant="secondary"
                    size="lg"
                  >
                    {heroContent.secondaryCtaLabel || 'How Circularity Works'}
                  </ButtonLink>
                </div>
              </div>

              <div className="lg:col-span-6">
                <figure className="relative overflow-hidden border border-stone-border bg-sand/40">
                  <div className="aspect-[3/4] max-h-[42rem] w-full overflow-hidden">
                    <EditorialImage
                      src={heroContent.imageUrl || HERO_MEDIA.image}
                      alt={HERO_MEDIA.imageAlt}
                      fallbackLabel="OriginArc Hero Editorial"
                    />
                  </div>
                  <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-border bg-surface px-5 py-3 font-sans text-[0.6875rem] uppercase tracking-wideLabel text-stone-muted">
                    <span>Natural Sunlight Editorial · Undyed Cotton &amp; Hemp</span>
                    <span className="text-terracotta">Warm Alabaster Study</span>
                  </figcaption>
                </figure>
              </div>
            </div>
          </PageContainer>
        </section>
      )}

      {/* SECTION 2: TRUST AND CERTIFICATIONS */}
      <section
        aria-label="Platform verification standards"
        className="border-b border-stone-border bg-surface py-8"
      >
        <PageContainer>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <p className="shrink-0 font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-stone-muted">
              Platform Verification Benchmarks
            </p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-center lg:gap-8">
              {PLATFORM_STANDARDS.map((standard) => (
                <li key={standard.name} className="group">
                  <span className="block font-serif text-lg font-medium tracking-wide text-forest">
                    {standard.name}
                  </span>
                  <span className="block font-sans text-[0.65rem] text-stone-subtle">
                    {standard.scopeNote}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-4 border-t border-stone-border/60 pt-3 font-sans text-[0.7rem] text-stone-subtle">
            Standards listed represent OriginArc review areas and certification frameworks evaluated
            during partner onboarding; individual product listings specify verified credentials where
            applicable.
          </p>
        </PageContainer>
      </section>

      {/* SECTION 3: SHOP BY CATEGORY */}
      <section className="border-b border-stone-border bg-alabaster py-16 sm:py-20 lg:py-24">
        <PageContainer>
          <SectionHeading
            eyebrow="Curated Departments"
            title="Shop by Category"
            description="Explore four core wardrobes grounded in heritage craft, biodegradable cellulose, and agricultural-waste textiles."
            actions={
              <ButtonLink to={ROUTES.public.shop} variant="secondary">
                View Shop All
              </ButtonLink>
            }
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STORE_CATEGORIES.map((category) => (
              <CategoryCard key={category.slug} category={category} />
            ))}
          </div>
        </PageContainer>
      </section>

      {/* SECTION 4: CURATED PARTNER BRANDS */}
      <section className="border-b border-stone-border bg-surface py-16 sm:py-20 lg:py-24">
        <PageContainer className="space-y-16 lg:space-y-24">
          <SectionHeading
            eyebrow="Founding Makers"
            title="Curated Partner Brands"
            description="Independent houses shaping circular apparel across artisanal craft, enduring natural-fibre heritage, and plastic-free activewear."
            actions={
              <ButtonLink to={ROUTES.public.brands} variant="secondary">
                All Partner Brands
              </ButtonLink>
            }
          />

          {/* BRAND 1: BANANA labs (Left Editorial Portrait + Right Craft Breakdown) */}
          <article className="grid items-center gap-8 border border-stone-border bg-alabaster p-6 sm:p-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <div className="aspect-[3/4] overflow-hidden border border-stone-border bg-sand/40">
                <EditorialImage
                  src={bananaLabs.heroImage}
                  alt={bananaLabs.heroImageAlt}
                  fallbackLabel={bananaLabs.name}
                />
              </div>
            </div>
            <div className="lg:col-span-7">
              <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                01 · {bananaLabs.originCountry}
              </p>
              <h3 className="mt-3 font-sans text-3xl font-semibold uppercase tracking-[0.18em] text-forest sm:text-4xl">
                {bananaLabs.name}
              </h3>
              <p className="mt-4 max-w-xl font-sans text-base leading-relaxed text-stone-muted">
                {bananaLabs.shortDescription}
              </p>
              <ul className="mt-6 grid gap-2.5 border-y border-stone-border py-5 sm:grid-cols-2">
                {bananaLabs.highlights.map((item) => (
                  <li key={item} className="flex items-center gap-2.5 font-sans text-sm text-forest">
                    <span className="h-1.5 w-1.5 shrink-0 bg-terracotta" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7">
                <ButtonLink to={`/brands/${bananaLabs.slug}`} variant="primary">
                  Discover Brand
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
              </div>
            </div>
          </article>

          {/* BRAND 2: CALIDA (Asymmetrical Reversed Split with Soft Sand Backdrop) */}
          <article className="grid items-center gap-8 border border-stone-border bg-sand/50 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12">
            <div className="order-2 lg:order-1 lg:col-span-7">
              <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                02 · {calida.originCountry} · Est. 1941
              </p>
              <h3 className="mt-3 font-serif text-4xl font-semibold tracking-[0.12em] text-forest sm:text-5xl">
                {calida.name}
              </h3>
              <p className="mt-4 max-w-xl font-sans text-base leading-relaxed text-stone-muted">
                {calida.shortDescription}
              </p>
              <ul className="mt-6 grid gap-2.5 border-y border-stone-border py-5 sm:grid-cols-2">
                {calida.highlights.map((item) => (
                  <li key={item} className="flex items-center gap-2.5 font-sans text-sm text-forest">
                    <span className="h-1.5 w-1.5 shrink-0 bg-forest" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7">
                <ButtonLink to={`/brands/${calida.slug}`} variant="primary">
                  Discover Brand
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
              </div>
            </div>
            <div className="order-1 lg:order-2 lg:col-span-5">
              <div className="aspect-[3/4] overflow-hidden border border-stone-border bg-surface">
                <EditorialImage
                  src={calida.heroImage}
                  alt={calida.heroImageAlt}
                  fallbackLabel={calida.name}
                />
              </div>
            </div>
          </article>

          {/* BRAND 3: Wellicious (Framed Gallery Layout with Editorial Accent Rule) */}
          <article className="grid items-center gap-8 border border-stone-border bg-forest p-6 text-alabaster sm:p-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <div className="aspect-[3/4] overflow-hidden border border-alabaster/20 bg-forest-dark">
                <EditorialImage
                  src={wellicious.heroImage}
                  alt={wellicious.heroImageAlt}
                  fallbackLabel={wellicious.name}
                />
              </div>
            </div>
            <div className="lg:col-span-7">
              <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta-light">
                03 · Circular Activewear Pioneer
              </p>
              <h3 className="mt-3 font-serif text-4xl italic font-medium tracking-wide text-alabaster sm:text-5xl">
                {wellicious.name}
              </h3>
              <p className="mt-4 max-w-xl font-sans text-base leading-relaxed text-alabaster/80">
                {wellicious.shortDescription}
              </p>
              <ul className="mt-6 grid gap-2.5 border-y border-alabaster/20 py-5 sm:grid-cols-2">
                {wellicious.highlights.map((item) => (
                  <li key={item} className="flex items-center gap-2.5 font-sans text-sm text-alabaster">
                    <span className="h-1.5 w-1.5 shrink-0 bg-terracotta-light" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7">
                <ButtonLink
                  to={`/brands/${wellicious.slug}`}
                  variant="accent"
                >
                  Discover Brand
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
              </div>
            </div>
          </article>
        </PageContainer>
      </section>

      {/* SECTION 5: FROM WASTE TO WARDROBE */}
      <section className="border-b border-stone-border bg-alabaster py-16 sm:py-20 lg:py-24">
        <PageContainer>
          <SectionHeading
            eyebrow="Material Provenance"
            title="From Waste to Wardrobe."
            description="Discover how agricultural by-products become beautiful, wearable materials."
            actions={
              <ButtonLink to={ROUTES.public.materialLab} variant="primary">
                Explore the Material Lab
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
            }
          />

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WASTE_TO_WARDROBE_STAGES.map((stage) => (
              <article key={stage.stepNumber} className="flex flex-col border border-stone-border bg-surface">
                <div className="aspect-[4/3] overflow-hidden border-b border-stone-border bg-sand/40">
                  <EditorialImage
                    src={stage.image}
                    alt={stage.imageAlt}
                    fallbackLabel={`Stage ${stage.stepNumber}`}
                  />
                </div>
                <div className="flex-1 p-5">
                  <span className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                    Stage {stage.stepNumber}
                  </span>
                  <h3 className="mt-2 font-serif text-2xl font-medium text-forest">
                    {stage.title}
                  </h3>
                  <p className="mt-2 font-sans text-sm leading-relaxed text-stone-muted">
                    {stage.summary}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* SECTION 6: FEATURED PRODUCTS */}
      <section className="border-b border-stone-border bg-surface py-16 sm:py-20 lg:py-24">
        <PageContainer>
          <SectionHeading
            eyebrow="Curated Selection · Demo Catalog"
            title="The Conscious Edit."
            description="Illustrative sample garments previewing category styling, circularity disclosures, and multi-brand presentation prior to live brand catalog onboarding."
            actions={
              <ButtonLink to={ROUTES.public.shop} variant="secondary">
                Shop All Demo Pieces
              </ButtonLink>
            }
          />

          <div className="mt-8">
            <Carousel
              label="The Conscious Edit featured products"
              itemLabels={SAMPLE_PRODUCTS.map((p) => p.title)}
              items={SAMPLE_PRODUCTS.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            />
          </div>

          <p className="mt-6 font-sans text-xs text-stone-subtle">
            Note: Product names, sample prices, and tags in The Conscious Edit are illustrative demo
            placeholders and do not represent live official SKUs or pricing from BANANA labs,
            CALIDA, or Wellicious.
          </p>
        </PageContainer>
      </section>

      {/* SECTION 7: IMPACT BANNER */}
      <section className="border-b border-stone-border bg-forest py-16 text-alabaster sm:py-20 lg:py-24">
        <PageContainer>
          <div className="max-w-2xl">
            <p className="font-sans text-xs font-medium uppercase tracking-editorial text-terracotta-light">
              Transparent Accountability
            </p>
            <h2 className="mt-3 font-serif text-4xl font-medium leading-tight text-alabaster sm:text-5xl">
              Better Fashion Begins with Better Choices.
            </h2>
            <p className="mt-4 font-sans text-sm leading-relaxed text-alabaster/80 sm:text-base">
              OriginArc measures progress honestly — distinguishing educational material goals from
              verified telemetry once partner catalogs go live.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {IMPACT_PILLARS.map((metric) => (
              <div
                key={metric.title}
                className="border border-alabaster/20 bg-forest-dark/60 p-6 sm:p-7"
              >
                <Badge tone="terracotta" className="border-terracotta-light/40 bg-terracotta/20 text-alabaster">
                  {metric.badge}
                </Badge>
                <h3 className="mt-4 font-serif text-2xl font-medium text-alabaster">
                  {metric.title}
                </h3>
                <p className="mt-3 font-sans text-sm leading-relaxed text-alabaster/75">
                  {metric.description}
                </p>
                <p className="mt-5 border-t border-alabaster/15 pt-3 font-sans text-[0.6875rem] uppercase tracking-wideLabel text-alabaster/60">
                  Verified live metric pending Step 3 catalog data
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10">
            <Link
              to={ROUTES.public.impact}
              className={cn(
                'inline-flex items-center gap-2 border border-alabaster/40 px-6 py-3 font-sans text-xs font-medium uppercase tracking-editorial text-alabaster transition-colors hover:bg-alabaster hover:text-forest',
              )}
            >
              Read Circularity &amp; Impact Standards
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </PageContainer>
      </section>

      {/* SECTION 8: NEWSLETTER */}
      <section className="bg-alabaster py-16 sm:py-20 lg:py-24">
        <PageContainer size="narrow">
          <div className="border border-stone-border bg-sand/55 p-8 sm:p-12">
            <SectionHeading
              align="center"
              eyebrow="Editorial Community"
              title="Join the Circular Movement."
              description="Discover thoughtful fashion, new collections and stories behind better materials."
            />
            <div className="mx-auto mt-8 max-w-lg">
              <NewsletterForm variant="editorial" />
            </div>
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
