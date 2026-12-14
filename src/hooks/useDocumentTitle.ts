import { useEffect } from 'react';
import { BRAND_IDENTITY } from '@/constants';

/**
 * Keeps document.title synchronized across SPA route transitions.
 */
export function useDocumentTitle(pageTitle: string) {
  useEffect(() => {
    document.title = pageTitle
      ? `${pageTitle} | ${BRAND_IDENTITY.name}`
      : `${BRAND_IDENTITY.name} | ${BRAND_IDENTITY.tagline}`;
  }, [pageTitle]);
}
