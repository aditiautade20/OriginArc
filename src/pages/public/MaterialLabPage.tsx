import { useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import {
  Accordion,
  Badge,
  ButtonLink,
  EditorialImage,
  SectionHeading,
  Tabs,
} from '@/components/common';
import { AlertBanner } from '@/components/feedback';
import { PageContainer } from '@/components/layout';
import { ROUTES } from '@/constants';
import {
  BANANA_FIBRE_STAGES,
  COTTON_AND_TENCEL_GUIDE,
  MATERIAL_LAB_MEDIA,
  PINATEX_STAGES,
} from '@/data/materials';
import { useDocumentTitle } from '@/hooks';
import { cn } from '@/utils';

const LINEAR_STEPS = [
  {
    step: 'Take',
    detail: 'Virgin fossil feedstocks or resource-intensive monocultures extracted for single-cycle production.',
  },
  {
    step: 'Make',
    detail: 'High-volume chemical dyeing, blended synthetics, and short-lived garment construction.',
  },
  {
    step: 'Waste',
    detail: 'Landfill disposal or incineration where mixed synthetics persist and shed microplastics.',
  },
] as const;

const CIRCULAR_STEPS = [
  {
    step: 'Harvest',
    detail: 'Regenerative plant fibres or post-harvest agricultural by-products such as banana stems and pineapple leaves.',
  },
  {
    step: 'Non-Toxic Processing',
    detail: 'Closed-loop lyocell recovery, enzyme purification, or low-impact botanical and GOTS-aligned dyeing.',
  },
  {
    step: 'Mindful Wear',
    detail: 'Timeless silhouettes engineered for longevity, gentle laundering, and repairability.',
  },
  {
    step: 'Take-Back / Compost',
    detail: 'Mono-material sorting for textile-to-textile recycling or controlled biological recovery where appropriate.',
  },
  {
    step: 'Soil Nutrients',
    detail: 'Verified untreated biological cellulose returns safely within active composting ecosystems.',
  },
] as const;

export function MaterialLabPage() {
  useDocumentTitle('Material Lab');
  const [selectedModel, setSelectedModel] = useState<'circular' | 'linear'>('circular');
  const [activeCircularStep, setActiveCircularStep] = useState(0);

  return (
    <>
      {/* HERO */}
      <section className="border-b border-stone-border bg-alabaster py-14 sm:py-20 lg:py-24">
        <PageContainer>
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="font-sans text-xs font-medium uppercase tracking-editorial text-terracotta">
                OriginArc Material Lab
              </p>
              <h1
                id="main-content"
                tabIndex={-1}
                className="mt-4 font-serif text-5xl font-medium leading-[1.05] tracking-tight text-forest sm:text-6xl"
              >
                Understanding What We Wear.
              </h1>
              <p className="mt-5 max-w-2xl font-sans text-base leading-relaxed text-stone-muted sm:text-lg">
                Explore the journey from agricultural waste and natural fibres to thoughtfully
                designed fashion.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <ButtonLink to={ROUTES.public.shop} variant="primary">
                  Shop Circular Materials
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
                <ButtonLink to={ROUTES.public.impact} variant="secondary">
                  Circularity &amp; Impact
                </ButtonLink>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:col-span-5">
              <div className="aspect-[4/3] overflow-hidden border border-stone-border bg-sand/40">
                <EditorialImage
                  src={MATERIAL_LAB_MEDIA.stage1Img}
                  alt="Harvested banana pseudostems and pineapple leaves in natural sunlight."
                  fallbackLabel="Agricultural By-Products"
                />
              </div>
              <div className="aspect-[4/3] overflow-hidden border border-stone-border bg-sand/40">
                <EditorialImage
                  src={MATERIAL_LAB_MEDIA.stage3Img}
                  alt="Wooden handloom weaving natural undyed organic cotton and banana-fibre yarn."
                  fallbackLabel="Handloom Transformation"
                />
              </div>
              <div className="col-span-2 aspect-[16/9] overflow-hidden border border-stone-border bg-sand/40">
                <EditorialImage
                  src={MATERIAL_LAB_MEDIA.stage2Img}
                  alt="Combed raw golden-cream banana and pineapple bast fibres drying in sunlight."
                  fallbackLabel="Fibre Extraction"
                />
              </div>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* SECTION 1: LINEAR VS CIRCULAR FASHION */}
      <section className="border-b border-stone-border bg-surface py-16 sm:py-20">
        <PageContainer>
          <SectionHeading
            eyebrow="Systems Comparison"
            title="Linear vs. Circular Fashion"
            description="Compare conventional take-make-waste extraction against restorative material cycles. Select a model to inspect each stage."
          />

          <div className="mt-8 flex flex-wrap gap-3" role="group" aria-label="Select fashion lifecycle model">
            <button
              type="button"
              aria-pressed={selectedModel === 'circular'}
              onClick={() => setSelectedModel('circular')}
              className={cn(
                'min-h-[2.75rem] border px-5 font-sans text-xs font-medium uppercase tracking-wideLabel transition-colors',
                selectedModel === 'circular'
                  ? 'border-forest bg-forest text-alabaster'
                  : 'border-stone-border bg-alabaster text-forest hover:border-forest',
              )}
            >
              Circular Model (5 Stages)
            </button>
            <button
              type="button"
              aria-pressed={selectedModel === 'linear'}
              onClick={() => setSelectedModel('linear')}
              className={cn(
                'min-h-[2.75rem] border px-5 font-sans text-xs font-medium uppercase tracking-wideLabel transition-colors',
                selectedModel === 'linear'
                  ? 'border-terracotta bg-terracotta text-alabaster'
                  : 'border-stone-border bg-alabaster text-forest hover:border-forest',
              )}
            >
              Linear Model (3 Stages)
            </button>
          </div>

          {selectedModel === 'circular' ? (
            <div className="mt-8 border border-stone-border bg-alabaster p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4 border-b border-stone-border pb-4">
                <div>
                  <Badge tone="forest">Circular Lifecycle</Badge>
                  <p className="mt-2 font-serif text-2xl text-forest">
                    Harvest &rarr; Non-Toxic Processing &rarr; Mindful Wear &rarr; Take-Back /
                    Compost &rarr; Soil Nutrients
                  </p>
                </div>
                <RefreshCw className="hidden h-6 w-6 text-terracotta sm:block" aria-hidden="true" />
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-5">
                {CIRCULAR_STEPS.map((item, idx) => {
                  const isActive = idx === activeCircularStep;
                  return (
                    <button
                      key={item.step}
                      type="button"
                      onClick={() => setActiveCircularStep(idx)}
                      aria-pressed={isActive}
                      className={cn(
                        'flex flex-col justify-between border p-4 text-left transition-colors',
                        isActive
                          ? 'border-forest bg-forest text-alabaster'
                          : 'border-stone-border bg-surface text-forest hover:border-forest/50',
                      )}
                    >
                      <span
                        className={cn(
                          'font-sans text-[0.65rem] font-semibold uppercase tracking-editorial',
                          isActive ? 'text-terracotta-light' : 'text-terracotta',
                        )}
                      >
                        0{idx + 1}
                      </span>
                      <span className="mt-2 font-serif text-xl font-medium">{item.step}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 border border-stone-border bg-surface p-5">
                <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                  Stage Focus: {CIRCULAR_STEPS[activeCircularStep]?.step}
                </p>
                <p className="mt-2 font-sans text-sm leading-relaxed text-stone-muted">
                  {CIRCULAR_STEPS[activeCircularStep]?.detail}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-8 border border-stone-border bg-sand/50 p-6 sm:p-8">
              <div className="border-b border-stone-border pb-4">
                <Badge tone="terracotta">Conventional Linear Model</Badge>
                <p className="mt-2 font-serif text-2xl text-forest">
                  Take &rarr; Make &rarr; Waste
                </p>
              </div>
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {LINEAR_STEPS.map((item, idx) => (
                  <div key={item.step} className="border border-stone-border bg-surface p-5">
                    <span className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                      Step 0{idx + 1}
                    </span>
                    <h3 className="mt-2 font-serif text-2xl text-forest">{item.step}</h3>
                    <p className="mt-2 font-sans text-sm leading-relaxed text-stone-muted">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </PageContainer>
      </section>

      {/* SECTION 2 & 3: FROM AGRICULTURAL WASTE TO TEXTILE (COMPACT TIMELINE TABS) */}
      <section className="border-b border-stone-border bg-alabaster py-12 sm:py-14">
        <PageContainer>
          <SectionHeading
            eyebrow="Agri-Waste Processes"
            title="From Agricultural Waste to Textile"
            description="Explore how agricultural by-products are transformed into sustainable textile materials."
          />

          <div className="mt-7">
            <Tabs
              ariaLabel="Agricultural-waste textile processes"
              items={[
                {
                  id: 'banana-fibre',
                  label: 'Banana Fibre',
                  panel: (
                    <ol className="relative flex flex-col gap-5 pt-2 lg:grid lg:grid-cols-6 lg:gap-4 lg:pt-3">
                      <span
                        aria-hidden="true"
                        className="absolute bottom-6 left-[1.125rem] top-5 w-px bg-stone-border lg:hidden"
                      />
                      <span
                        aria-hidden="true"
                        className="hidden lg:absolute lg:left-4 lg:right-4 lg:top-[1.875rem] lg:block lg:h-px lg:bg-stone-border"
                      />
                      {BANANA_FIBRE_STAGES.map((item) => (
                        <li
                          key={item.stage}
                          className="relative flex items-start gap-4 lg:flex-col lg:gap-3"
                        >
                          <span className="relative z-10 inline-flex h-9 w-9 shrink-0 items-center justify-center border border-stone-border bg-alabaster font-sans text-xs font-semibold tracking-editorial text-terracotta">
                            {item.stage}
                          </span>
                          <div className="min-w-0 pt-0.5 lg:pt-0">
                            <h3 className="font-serif text-lg font-medium leading-snug text-forest">
                              {item.title}
                            </h3>
                            <p className="mt-1 font-sans text-xs leading-relaxed text-stone-muted">
                              {item.detail}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  ),
                },
                {
                  id: 'pinatex',
                  label: 'Piñatex',
                  panel: (
                    <ol className="relative flex flex-col gap-5 pt-2 lg:grid lg:grid-cols-6 lg:gap-4 lg:pt-3">
                      <span
                        aria-hidden="true"
                        className="absolute bottom-6 left-[1.125rem] top-5 w-px bg-stone-border lg:hidden"
                      />
                      <span
                        aria-hidden="true"
                        className="hidden lg:absolute lg:left-4 lg:right-4 lg:top-[1.875rem] lg:block lg:h-px lg:bg-stone-border"
                      />
                      {PINATEX_STAGES.map((item) => (
                        <li
                          key={item.stage}
                          className="relative flex items-start gap-4 lg:flex-col lg:gap-3"
                        >
                          <span className="relative z-10 inline-flex h-9 w-9 shrink-0 items-center justify-center border border-stone-border bg-alabaster font-sans text-xs font-semibold tracking-editorial text-terracotta">
                            {item.stage}
                          </span>
                          <div className="min-w-0 pt-0.5 lg:pt-0">
                            <h3 className="font-serif text-lg font-medium leading-snug text-forest">
                              {item.title}
                            </h3>
                            <p className="mt-1 font-sans text-xs leading-relaxed text-stone-muted">
                              {item.detail}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  ),
                },
              ]}
            />
          </div>
        </PageContainer>
      </section>

      {/* SECTION 4: ORGANIC COTTON AND TENCEL */}
      <section className="bg-surface py-16 sm:py-20">
        <PageContainer>
          <SectionHeading
            eyebrow="Plant &amp; Regenerated Cellulosics"
            title="Organic Cotton and TENCEL™"
            description="Sourcing, closed-loop processing, garment longevity, and realistic end-of-life considerations."
          />

          <AlertBanner
            tone="warning"
            className="mt-8"
            title="Important End-of-Life Context"
            description="Natural or cellulosic origin does not mean every garment automatically biodegrades in every environment. Fibre blends, synthetic sewing thread, dye chemistry, surface coatings, and moisture/oxygen disposal conditions all govern whether a piece can safely compost or be recycled."
          />

          <div className="mt-8 grid items-center gap-8 border border-stone-border bg-alabaster p-6 lg:grid-cols-12">
            <div className="aspect-[4/3] overflow-hidden border border-stone-border lg:col-span-4">
              <EditorialImage
                src={MATERIAL_LAB_MEDIA.organicCottonImg}
                alt="Raw organic cotton boll ripening in warm golden sunlight."
                fallbackLabel="Organic Cotton Field"
              />
            </div>
            <div className="lg:col-span-8">
              <p className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                Cellulosic Stewardship
              </p>
              <h3 className="mt-2 font-serif text-2xl text-forest">
                From Soil Cultivation to Closed-Loop Pulp Spinning
              </h3>
              <p className="mt-2 font-sans text-sm leading-relaxed text-stone-muted">
                Organic cotton and TENCEL™ lyocell anchor breathable everyday wear and activewear
                across OriginArc partner collections. Expand each dossier below to examine
                sourcing, processing, longevity, and end-of-life conditions.
              </p>
            </div>
          </div>

          <div className="mt-8">
            <Accordion
              label="Organic Cotton and TENCEL Material Dossiers"
              items={COTTON_AND_TENCEL_GUIDE.map((fibre, index) => ({
                id: fibre.id,
                title: fibre.label,
                subtitle: 'Expand sourcing, textile processing, longevity & end-of-life notes',
                defaultOpen: index === 0,
                content: (
                  <div className="grid gap-6 md:grid-cols-2">
                    <div>
                      <h4 className="font-sans text-xs font-semibold uppercase tracking-editorial text-forest">
                        Material Sourcing
                      </h4>
                      <p className="mt-1.5">{fibre.sourcing}</p>
                    </div>
                    <div>
                      <h4 className="font-sans text-xs font-semibold uppercase tracking-editorial text-forest">
                        Textile Processing
                      </h4>
                      <p className="mt-1.5">{fibre.processing}</p>
                    </div>
                    <div>
                      <h4 className="font-sans text-xs font-semibold uppercase tracking-editorial text-forest">
                        Garment Longevity
                      </h4>
                      <p className="mt-1.5">{fibre.longevity}</p>
                    </div>
                    <div>
                      <h4 className="font-sans text-xs font-semibold uppercase tracking-editorial text-terracotta">
                        End-of-Life Considerations
                      </h4>
                      <p className="mt-1.5">{fibre.endOfLife}</p>
                    </div>
                  </div>
                ),
              }))}
            />
          </div>
        </PageContainer>
      </section>
    </>
  );
}
