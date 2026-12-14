import { Badge } from '@/components/common';
import type { ProductRevisionStatus, ProductWorkflowStatus, StockStatus } from '@/types';

const PRODUCT_STATUS_TONES: Record<
  ProductWorkflowStatus,
  'sand' | 'neutral' | 'forest' | 'terracotta' | 'warning'
> = {
  Draft: 'neutral',
  'Pending Approval': 'sand',
  Published: 'forest',
  Rejected: 'warning',
  'Changes Requested': 'terracotta',
  'Out of Stock': 'warning',
};

const STOCK_STATUS_TONES: Record<
  StockStatus,
  'sand' | 'neutral' | 'forest' | 'terracotta' | 'warning'
> = {
  'In Stock': 'forest',
  'Low Stock': 'terracotta',
  'Out of Stock': 'warning',
};

const REVISION_STATUS_TONES: Record<
  Exclude<ProductRevisionStatus, 'None'>,
  'sand' | 'neutral' | 'forest' | 'terracotta' | 'warning'
> = {
  'Pending Approval': 'sand',
  'Changes Requested': 'terracotta',
  Rejected: 'warning',
};

export function ProductStatusBadge({ status }: { status: ProductWorkflowStatus }) {
  return <Badge tone={PRODUCT_STATUS_TONES[status]}>{status}</Badge>;
}

export function StockStatusBadge({ status }: { status: StockStatus }) {
  return <Badge tone={STOCK_STATUS_TONES[status]}>{status}</Badge>;
}

export function ProductRevisionBadge({
  revisionStatus,
}: {
  revisionStatus: ProductRevisionStatus;
}) {
  if (revisionStatus === 'None') {
    return null;
  }
  return <Badge tone={REVISION_STATUS_TONES[revisionStatus]}>Edit: {revisionStatus}</Badge>;
}
