import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { SAMPLE_PRODUCTS } from '@/data/catalog';
import { useAuth } from '@/hooks/useAuth';
import { customerService } from '@/services';
import { WishlistContext } from './wishlistContextStore';

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user, profile, isConfigured } = useAuth();
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isConfigured || !user || profile?.role !== 'customer') {
      setSavedSlugs([]);
      return;
    }

    let active = true;
    setIsLoading(true);
    void customerService
      .listWishlistSlugs(user.id)
      .then((slugs) => {
        if (active) setSavedSlugs(slugs);
      })
      .catch(() => {
        if (active) setSavedSlugs([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isConfigured, profile?.role, user]);

  const isSaved = useCallback(
    (slug: string) => savedSlugs.includes(slug),
    [savedSlugs],
  );

  const toggleWishlist = useCallback(
    async (slug: string) => {
      const exists = savedSlugs.includes(slug);
      setSavedSlugs((prev) =>
        exists ? prev.filter((item) => item !== slug) : [slug, ...prev],
      );

      if (isConfigured && user && profile?.role === 'customer') {
        try {
          if (exists) {
            await customerService.removeWishlistSlug(user.id, slug);
          } else {
            await customerService.addWishlistSlug(user.id, slug);
          }
        } catch {
          // Revert optimistic update if persistence fails
          setSavedSlugs((prev) =>
            exists ? [slug, ...prev] : prev.filter((item) => item !== slug),
          );
        }
      }
    },
    [isConfigured, profile?.role, savedSlugs, user],
  );

  const removeFromWishlist = useCallback(
    async (slug: string) => {
      setSavedSlugs((prev) => prev.filter((item) => item !== slug));
      if (isConfigured && user && profile?.role === 'customer') {
        await customerService.removeWishlistSlug(user.id, slug).catch(() => {});
      }
    },
    [isConfigured, profile?.role, user],
  );

  const savedProducts = useMemo(
    () => SAMPLE_PRODUCTS.filter((p) => savedSlugs.includes(p.slug)),
    [savedSlugs],
  );

  const value = useMemo(
    () => ({
      savedSlugs,
      savedProducts,
      isLoading,
      isSaved,
      toggleWishlist,
      removeFromWishlist,
    }),
    [savedSlugs, savedProducts, isLoading, isSaved, toggleWishlist, removeFromWishlist],
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}
