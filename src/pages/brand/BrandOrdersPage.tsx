import { ShoppingBag } from 'lucide-react';
import { ButtonLink, SectionHeading } from '@/components/common';
import { EmptyState } from '@/components/feedback';
import { ROUTES } from '@/constants';
import { useDocumentTitle } from '@/hooks';

export function BrandOrdersPage() {
  useDocumentTitle('Orders');
  return (
    <div className="space-y-8">
      <div className="border-b border-stone-border pb-6">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Fulfillment"
          title="Vendor Orders"
          description="View and fulfill customer purchases scoped directly to your approved brand studio."
        />
      </div>

      <EmptyState
        eyebrow="Order Management"
        title="No customer orders received yet"
        description="OriginArc's multi-vendor checkout and order management system (`orders`, `vendor_orders`, and `shipments`) activates in the upcoming Order Management phase. Real customer orders will appear here once customers complete purchases."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <ButtonLink to={ROUTES.brand.products} variant="primary">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Manage My Products
            </ButtonLink>
            <ButtonLink to={ROUTES.brand.inventory} variant="secondary">
              Check Inventory
            </ButtonLink>
          </div>
        }
      />
    </div>
  );
}
