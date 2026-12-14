import { Badge } from '@/components/common';
import type { BrandApplicationStatus } from '@/types';

const STATUS_TONE_MAP: Record<
  BrandApplicationStatus,
  'sand' | 'neutral' | 'forest' | 'terracotta' | 'warning'
> = {
  Pending: 'sand',
  'Under Review': 'neutral',
  Approved: 'forest',
  Rejected: 'warning',
  'More Information Required': 'terracotta',
};

export function BrandApplicationStatusBadge({ status }: { status: BrandApplicationStatus }) {
  return <Badge tone={STATUS_TONE_MAP[status]}>{status}</Badge>;
}
