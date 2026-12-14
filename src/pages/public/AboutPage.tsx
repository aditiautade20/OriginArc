import { ArrowRight } from 'lucide-react';
import { Badge, ButtonLink, SectionHeading } from '@/components/common';
import { BrandCard, EditorialCard } from '@/components/cards';
import { PageContainer } from '@/components/layout';
import { BRAND_IDENTITY, ROUTES } from '@/constants';
import { PARTNER_BRANDS } from '@/data/catalog';
import { useDocumentTitle } from '@/hooks';

const THREE_PILLARS = [
  {
    number: '01',
    title: 'Clean Material Inputs',
    description:
      'Prioritizing certified organic fibres, closed-loop regenerated cellulosics, and agricultural residues free from unnecessary toxic finishes or virgin petroleum synthetics.',
  },
  {
    number: '02',
    title: 'Ethical Craft and Fair Wages',
    description:
      'Supporting independent makers and artisan textile communities with transparent production disclosures and fair compensation across the value chain.',
  },
  {
    number: '03',
    title: 'End-of-Life Circularity',
    description:
      'Designing for durability first, followed by repairability, mono-material recyclability, and verified take-back or composting pathways where conditions permit.',
  },
] as const;

const STORY_CHALLENGES = [
  {
    title: 'Greenwashing',
    detail:
      'Vague sustainability slogans and unverified "eco" labels erode customer trust across mainstream apparel.',
  },
  {
    title: 'Fragmented Sustainable Discovery',
    detail:
      'Conscious shoppers struggle to locate authentic circular and agri-waste ateliers scattered across regional markets.',
  },
  {
    title: 'Lack of Transparent Material Information',
    detail:
      'Garment listings rarely disclose fibre extraction methods, dye chemistry, coatings, or real end-of-life constraints.',
  },
  {
    title: 'Difficulty Identifying Circular Brands',
    detail:
      'Distinguishing genuine circular-by-design labels from conventional brands running isolated capsule drops requires rigorous vetting.',
  },
] as const;

export function AboutPage() {
  useDocumentTitle('About Us');

  return (
    <>
      {/* Hero */}
      <section className="border-b border-stone-border bg-alabaster py-14 sm:py-20 lg:py-24">
        <PageContainer>
          <Badge tone="sand" className="mb-4">
            About OriginArc
          </Badge>
          <h1
            id="main-content"
            tabIndex={-1}
            className="max-w-4xl font-serif text-5xl font-medium leading-[1.05] tracking-tight text-forest sm:text-6xl"
          >
            Fashion With a More Thoughtful Beginning.
          </h1>
          <p className="mt-6 max-w-2xl font-sans text-base leading-relaxed text-stone-muted sm:text-lg">
            {BRAND_IDENTITY.mission}
          </p>
        </PageContainer>
      </section>

      {/* Our Story */}
      <section className="border-b border-stone-border bg-surface py-16 sm:py-20">
        <PageContainer>
          <SectionHeading
            eyebrow="Our Story"
            title="Why OriginArc Exists"
            description="OriginArc was conceived to bring clarity, material literacy, and editorial rigor to circular fashion discovery."
          />

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {STORY_CHALLENGES.map((item) => (
              <EditorialCard key={item.title}>
                <h3 className="font-serif text-2xl text-forest">{item.title}</h3>
                <p className="mt-2.5 font-sans text-sm leading-relaxed text-stone-muted">
                  {item.detail}
                </p>
              </EditorialCard>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Our Mission & Three Pillars */}
      <section className="border-b border-stone-border bg-alabaster py-16 sm:py-20">
        <PageContainer className="space-y-16">
          <div className="border border-stone-border bg-sand/55 p-8 sm:p-12">
            <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
              Our Mission
            </p>
            <h2 className="mt-3 max-w-3xl font-serif text-3xl leading-snug text-forest sm:text-4xl">
              Bring verified circular fashion brands together in one transparent marketplace.
            </h2>
          </div>

          <div>
            <SectionHeading
              eyebrow="Core Principles"
              title="Our Three Pillars"
              description="Every editorial decision and brand onboarding evaluation maps directly to three foundational commitments."
            />

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {THREE_PILLARS.map((pillar) => (
                <EditorialCard key={pillar.number}>
                  <span className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                    Pillar {pillar.number}
                  </span>
                  <h3 className="mt-3 font-serif text-2xl text-forest">{pillar.title}</h3>
                  <p className="mt-3 font-sans text-sm leading-relaxed text-stone-muted">
                    {pillar.description}
                  </p>
                </EditorialCard>
              ))}
            </div>
          </div>
        </PageContainer>
      </section>

      {/* How We Vet Brands */}
      <section className="border-b border-stone-border bg-surface py-16 sm:py-20">
        <PageContainer>
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <SectionHeading
                eyebrow="Onboarding Governance"
                title="How We Vet Brands"
                description="OriginArc does not operate as an open-upload marketplace. Prospective labels submit structured material, production, and supporting evidence dossiers reviewed by the platform owner prior to approval."
              />
              <ul className="mt-6 space-y-3 text-sm text-stone-muted">
                <li className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-terracotta" aria-hidden="true" />
                  <span>
                    Brands submit fibre origin, dye/chemical policies, manufacturing location, and
                    available third-party certificates for review.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-terracotta" aria-hidden="true" />
                  <span>
                    Every brand-submitted product undergoes secondary review before becoming
                    publicly visible in the storefront.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-terracotta" aria-hidden="true" />
                  <span>
                    We state verification scope transparently: listing a brand means it aligns
                    with OriginArc&apos;s direction, while product-level certifications are only
                    displayed where explicitly verified.
                  </span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-5">
              <div className="border border-stone-border bg-sand/50 p-7">
                <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                  Partner Onboarding
                </p>
                <h3 className="mt-2 font-serif text-2xl text-forest">
                  Interested in joining OriginArc?
                </h3>
                <p className="mt-3 font-sans text-sm leading-relaxed text-stone-muted">
                  Review our onboarding criteria and prepare your material provenance documentation.
                </p>
                <div className="mt-6">
                  <ButtonLink to={ROUTES.public.becomeAPartner} variant="primary">
                    Become a Brand Partner
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </ButtonLink>
                </div>
              </div>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Meet the Founding Makers */}
      <section className="bg-alabaster py-16 sm:py-20">
        <PageContainer>
          <SectionHeading
            eyebrow="Founding Makers"
            title="Meet the Founding Makers"
            description="Three distinct houses representing artisanal Indian craft, enduring Swiss natural-fibre heritage, and circular activewear innovation."
          />
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {PARTNER_BRANDS.map((brand) => (
              <BrandCard key={brand.slug} brand={brand} />
            ))}
          </div>
        </PageContainer>
      </section>
    </>
  );
}
