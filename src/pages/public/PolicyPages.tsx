import { ButtonLink, SectionHeading } from '@/components/common';
import { PageContainer } from '@/components/layout';
import { ROUTES } from '@/constants';
import { useDocumentTitle } from '@/hooks';

interface PolicyTemplateProps {
  title: string;
  eyebrow: string;
  description: string;
  sections: Array<{ heading: string; body: string }>;
}

function PolicyTemplate({ title, eyebrow, description, sections }: PolicyTemplateProps) {
  useDocumentTitle(title);

  return (
    <PageContainer size="narrow" className="py-14 sm:py-20">
      <div className="border-b border-stone-border pb-8">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow={eyebrow}
          title={title}
          description={description}
        />
      </div>

      <div className="mt-10 space-y-6">
        {sections.map((section) => (
          <section key={section.heading} className="border border-stone-border bg-surface p-6 sm:p-8">
            <h2 className="font-serif text-2xl text-forest">{section.heading}</h2>
            <p className="mt-3 font-sans text-sm leading-relaxed text-stone-muted">
              {section.body}
            </p>
          </section>
        ))}
      </div>

      <div className="mt-10">
        <ButtonLink to={ROUTES.public.shop} variant="secondary">
          Return to Shop All
        </ButtonLink>
      </div>
    </PageContainer>
  );
}

export function ReturnTakeBackPolicyPage() {
  return (
    <PolicyTemplate
      eyebrow="Circular Care & Returns"
      title="Return and Take-Back Policy"
      description="Policy framework for unworn customer returns and end-of-life garment take-back pathways."
      sections={[
        {
          heading: 'Standard Returns',
          body: 'Once live OriginArc checkout is enabled, unworn garments in original condition with intact tags will be eligible for return within the published return window coordinated through OriginArc.',
        },
        {
          heading: 'End-of-Life Take-Back',
          body: 'OriginArc collaborates with approved partner brands to document repair options, mono-material recycling, or controlled composting pathways where product composition supports biological recovery.',
        },
      ]}
    />
  );
}

export function PrivacyPolicyPage() {
  return (
    <PolicyTemplate
      eyebrow="Platform Trust"
      title="Privacy Policy"
      description="How OriginArc handles visitor and future customer account data transparently."
      sections={[
        {
          heading: 'Data Collection Scope',
          body: 'During this public storefront preview, browsing, cart drawer state, and currency selection stay locally in your browser session. Newsletter preview validation does not transmit or store emails yet.',
        },
        {
          heading: 'Authentication & Order Privacy',
          body: 'When live Supabase authentication and direct OriginArc checkout launch in subsequent steps, personal details will be isolated under PostgreSQL Row Level Security (RLS) and shared with approved brands strictly for order fulfillment.',
        },
      ]}
    />
  );
}

export function TermsConditionsPage() {
  return (
    <PolicyTemplate
      eyebrow="Marketplace Terms"
      title="Terms and Conditions"
      description="Framework governing OriginArc storefront usage, demo catalog disclaimers, and partner curation."
      sections={[
        {
          heading: 'Illustrative Catalog Notice',
          body: 'Products, pricing, and sample tags displayed in Step 2 are illustrative demonstration entries and do not constitute binding commercial offers until live partner catalogs and payment processing are activated.',
        },
        {
          heading: 'Curated Multi-Brand Model',
          body: 'OriginArc acts as the unified curated marketplace platform where prospective brands apply for approval and every submitted product passes owner review prior to public listing.',
        },
      ]}
    />
  );
}
