import { ArrowRight } from 'lucide-react';
import { Badge, ButtonLink, SectionHeading } from '@/components/common';
import { EditorialCard } from '@/components/cards';
import { AlertBanner } from '@/components/feedback';
import { PageContainer } from '@/components/layout';
import { ROUTES } from '@/constants';
import { useDocumentTitle } from '@/hooks';

const TRANSPARENCY_TOPICS = [
  {
    eyebrow: '01 · Philosophy',
    title: 'OriginArc Circularity Philosophy',
    body: 'Circular fashion requires designing garments for long useful lives first, using non-toxic natural or closed-loop cellulosic inputs, and avoiding blended fossil synthetics that trap materials in waste streams.',
  },
  {
    eyebrow: '02 · Disclosure',
    title: 'Material Transparency',
    body: 'Every listing on OriginArc is structured to disclose fibre composition percentages, agricultural feedstock origins, and processing chemistry—replacing vague marketing claims with plain-language facts.',
  },
  {
    eyebrow: '03 · Governance',
    title: 'Brand Vetting Standards',
    body: 'Prospective brands undergo owner review covering material inputs, artisan or mill provenance, and certification documentation. Only verified claims are attributed to individual products.',
  },
  {
    eyebrow: '04 · Feedstocks',
    title: 'Agricultural Waste Utilization',
    body: 'Diverting post-harvest banana pseudostems and pineapple leaves into spinnable bast fibres and non-woven Piñafelt reduces agricultural residue burning while generating secondary farm income.',
  },
  {
    eyebrow: '05 · Microplastics',
    title: 'Microplastic Considerations',
    body: 'Conventional polyester, nylon, and acrylic release persistent synthetic microfibres during wear and washing. OriginArc prioritizes natural plant fibres and closed-loop wood-pulp cellulosics.',
  },
  {
    eyebrow: '06 · Longevity',
    title: 'Repair, Reuse & Take-Back',
    body: 'The lowest-impact garment is the one already in your wardrobe. We encourage cold washing, repair before replacement, and structured brand take-back or mono-material composting pathways where facilities exist.',
  },
] as const;

export function ImpactPage() {
  useDocumentTitle('Circularity & Impact');

  return (
    <>
      <section className="border-b border-stone-border bg-alabaster py-14 sm:py-20 lg:py-24">
        <PageContainer>
          <Badge tone="sand" className="mb-4">
            Transparency Ledger
          </Badge>
          <h1
            id="main-content"
            tabIndex={-1}
            className="max-w-4xl font-serif text-5xl font-medium leading-[1.05] tracking-tight text-forest sm:text-6xl"
          >
            Circularity &amp; Impact Standards.
          </h1>
          <p className="mt-6 max-w-2xl font-sans text-base leading-relaxed text-stone-muted sm:text-lg">
            How OriginArc approaches material verification, agricultural-waste transformation,
            microplastic prevention, and honest end-of-life responsibility.
          </p>
        </PageContainer>
      </section>

      <section className="border-b border-stone-border bg-surface py-14 sm:py-16">
        <PageContainer>
          <AlertBanner
            tone="info"
            title="Distinguishing Verified Metrics from Educational Guidance"
            description="OriginArc does not fabricate aggregate environmental savings or numerical impact claims. Verified platform metrics (such as total kilograms of agricultural residue utilized or verified orders fulfilled) will be published here only once live catalog and order telemetry are connected."
          />

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {TRANSPARENCY_TOPICS.map((topic) => (
              <EditorialCard key={topic.title}>
                <p className="font-sans text-[0.6875rem] font-semibold uppercase tracking-editorial text-terracotta">
                  {topic.eyebrow}
                </p>
                <h2 className="mt-3 font-serif text-2xl text-forest">{topic.title}</h2>
                <p className="mt-3 font-sans text-sm leading-relaxed text-stone-muted">
                  {topic.body}
                </p>
              </EditorialCard>
            ))}
          </div>
        </PageContainer>
      </section>

      <section className="bg-sand/55 py-16 sm:py-20">
        <PageContainer>
          <SectionHeading
            eyebrow="Deepen Your Knowledge"
            title="Inspect the Fibres Behind the Platform"
            description="Visit the Material Lab for stage-by-stage explanations of Banana Fibre, Piñatex, Organic Cotton, and TENCEL processing."
            actions={
              <ButtonLink to={ROUTES.public.materialLab} variant="primary">
                Open Material Lab
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
            }
          />
        </PageContainer>
      </section>
    </>
  );
}
