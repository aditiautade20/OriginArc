import { ButtonLink, SectionHeading } from '@/components/common';
import { ROUTES } from '@/constants';
import { useDocumentTitle } from '@/hooks';
import { BrandProfilePage } from './BrandProfilePage';

export function BrandCircularityPage() {
  useDocumentTitle('Circularity & Certifications');
  return (
    <div className="space-y-6">
      <div className="border-b border-stone-border pb-6">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Sustainability Evidence"
          title="Circularity &amp; Verification Disclosures"
          description="Submit material provenance, fiber details, and sustainability updates inside your Brand Profile for OriginArc owner review."
        />
      </div>
      <ButtonLink to={ROUTES.brand.profile} variant="primary">
        Open Brand Profile &amp; Sustainability Disclosures
      </ButtonLink>
    </div>
  );
}

export function BrandChangeRequestsPage() {
  return <BrandProfilePage />;
}
