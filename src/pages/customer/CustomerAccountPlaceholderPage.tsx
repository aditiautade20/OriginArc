import { EmptyState } from '@/components/feedback';
import { PageContainer } from '@/components/layout';
import { useDocumentTitle } from '@/hooks';

/**
 * Customer account routes will be developed in a subsequent step.
 * This placeholder establishes the `pages/customer` architectural module.
 */
export function CustomerAccountPlaceholderPage() {
  useDocumentTitle('Customer Account');

  return (
    <PageContainer size="narrow" className="py-16">
      <EmptyState
        eyebrow="Customer Portal"
        title="Customer Account Routes Planned"
        description="Profile preferences, order history, shipment tracking, and saved wishlists will be introduced in a subsequent step."
      />
    </PageContainer>
  );
}
