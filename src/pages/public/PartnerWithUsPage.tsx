import { ArrowRight, CheckCircle2, ClipboardCheck, Leaf, ShieldCheck } from 'lucide-react';
import {
  Badge,
  ButtonLink,
  OriginArcLogo,
  SectionHeading,
} from '@/components/common';
import { EditorialCard } from '@/components/cards';
import { PageContainer } from '@/components/layout';
import { BRAND_IDENTITY, ROUTES } from '@/constants';
import { useDocumentTitle } from '@/hooks';

const PARTNER_BENEFITS = [
  {
    icon: Leaf,
    eyebrow: '01 · Material Literacy',
    title: 'An Audience Seeking Provenance',
    description:
      'Connect directly with conscious shoppers across India and beyond who value organic, agricultural-waste, and microplastic-free textiles over fast-fashion noise.',
  },
  {
    icon: ShieldCheck,
    eyebrow: '02 · Curated Credibility',
    title: 'Verified Editorial Context',
    description:
      'Every partner sits alongside pioneering circular labels in an uncrowded, high-trust editorial marketplace without race-to-the-bottom discounting.',
  },
  {
    icon: ClipboardCheck,
    eyebrow: '03 · Unified Checkout',
    title: 'Direct OriginArc Fulfillment',
    description:
      'Approved houses receive dedicated Partner Studio access to submit products, manage inventory, and fulfill vendor-split customer orders placed through OriginArc.',
  },
] as const;

const ONBOARDING_STEPS = [
  {
    step: 'Step 01',
    title: 'Submit Brand Application',
    detail:
      'Share your atelier story, primary materials, manufacturing practices, waste management, end-of-life approach, and any optional supporting certificates or catalogue PDFs.',
  },
  {
    step: 'Step 02',
    title: 'Owner Curation & Review',
    detail:
      'Our platform owner reviews every submission manually—moving applications to Under Review, requesting clarification if needed, and verifying any claimed certifications.',
  },
  {
    step: 'Step 03',
    title: 'Partner Studio Activation',
    detail:
      'Upon approval, your brand profile is created and your account receives access to the Brand Partner Dashboard to submit garments for catalog approval.',
  },
] as const;

export function PartnerWithUsPage() {
  useDocumentTitle('Partner With OriginArc');

  return (
    <>
      {/* Hero */}
      <section className="border-b border-stone-border bg-alabaster py-14 sm:py-20 lg:py-24">
        <PageContainer>
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <div className="mb-5">
                <OriginArcLogo size="sm" asLink={false} subtitle="Brand Onboarding" />
              </div>
              <Badge tone="sand" className="mb-4">
                Curated Multi-Brand Marketplace
              </Badge>
              <h1
                id="main-content"
                tabIndex={-1}
                className="font-serif text-5xl font-medium leading-[1.05] tracking-tight text-forest sm:text-6xl"
              >
                Build the Future of Circular Fashion Together.
              </h1>
              <p className="mt-5 max-w-2xl font-sans text-base leading-relaxed text-stone-muted sm:text-lg">
                {BRAND_IDENTITY.mission} We partner selectively with independent brands grounded in
                agricultural-waste innovation, organic natural fibres, and responsible production.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <ButtonLink to={ROUTES.public.brandApply} variant="primary" size="lg">
                  Apply as a Brand
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
                <ButtonLink to={ROUTES.public.brandApplicationStatus} variant="secondary" size="lg">
                  Track Application Status
                </ButtonLink>
              </div>
            </div>

            <div className="border border-stone-border bg-sand/55 p-7 sm:p-9 lg:col-span-4">
              <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                What We Look For
              </p>
              <ul className="mt-5 space-y-3.5 text-sm text-forest">
                {[
                  'Natural, organic, recycled, or agricultural-waste fibre foundations',
                  'Transparent dyeing, water stewardship, and fair artisan wages',
                  'Thoughtful end-of-life pathways (longevity, repair, or circular recovery)',
                  'Honest claims—formal certifications are welcome but never mandatory to apply',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
                    <span className="leading-relaxed text-stone-muted">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Why Partner */}
      <section className="border-b border-stone-border bg-surface py-16 sm:py-20">
        <PageContainer>
          <SectionHeading
            eyebrow="Why OriginArc"
            title="Designed for Thoughtful Fashion Houses"
            description="OriginArc eliminates greenwashing noise by uniting verified circular labels on one editorial storefront."
          />
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {PARTNER_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <EditorialCard key={item.title}>
                  <div className="flex items-center justify-between">
                    <span className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
                      {item.eyebrow}
                    </span>
                    <Icon className="h-4 w-4 text-forest" aria-hidden="true" />
                  </div>
                  <h2 className="mt-3 font-serif text-2xl text-forest">{item.title}</h2>
                  <p className="mt-3 font-sans text-sm leading-relaxed text-stone-muted">
                    {item.description}
                  </p>
                </EditorialCard>
              );
            })}
          </div>
        </PageContainer>
      </section>

      {/* Approval Process */}
      <section className="bg-alabaster py-16 sm:py-20">
        <PageContainer>
          <SectionHeading
            eyebrow="Curation Workflow"
            title="How Brand Approval Works"
            description="Every brand application is reviewed manually by OriginArc before Partner Studio access is enabled."
          />

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {ONBOARDING_STEPS.map((item) => (
              <article key={item.step} className="border border-stone-border bg-surface p-7">
                <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                  {item.step}
                </p>
                <h3 className="mt-3 font-serif text-2xl text-forest">{item.title}</h3>
                <p className="mt-3 font-sans text-sm leading-relaxed text-stone-muted">
                  {item.detail}
                </p>
              </article>
            ))}
          </div>

          <div className="mt-12 border border-stone-border bg-forest p-8 text-alabaster sm:p-10 lg:flex lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta-light">
                Ready to Apply?
              </p>
              <h2 className="mt-2 font-serif text-3xl text-alabaster">
                Submit your brand dossier for owner review.
              </h2>
              <p className="mt-2 font-sans text-sm text-alabaster/80">
                Receive a unique application reference number immediately upon submission and track
                updates anytime.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3 lg:mt-0">
              <ButtonLink to={ROUTES.public.brandApply} variant="accent" size="lg">
                Apply as a Brand
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>
        </PageContainer>
      </section>
    </>
  );
}
