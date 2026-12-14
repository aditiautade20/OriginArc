import { createContext } from 'react';
import type { SampleProduct } from '@/types';

export interface WishlistContextValue {
  savedSlugs: string[];
  savedProducts: SampleProduct[];
  isLoading: boolean;
  isSaved: (slug: string) => boolean;
  toggleWishlist: (slug: string) => Promise<void>;
  removeFromWishlist: (slug: string) => Promise<void>;
}

export const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);
