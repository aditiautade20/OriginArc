import { useCallback, useMemo, useState, type ReactNode } from 'react';
import type { CartItem, SampleProduct } from '@/types';
import { CartContext } from './cartContextStore';

/**
 * Frontend-only temporary shopping bag state for Step 2 customer experience.
 * Stores numeric INR values; persistent checkout will be wired in later steps.
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback((product: SampleProduct, size?: string) => {
    const resolvedSize = size ?? product.sizes[0] ?? 'One Size';
    setItems((current) => {
      const existing = current.find(
        (entry) => entry.product.id === product.id && entry.size === resolvedSize,
      );
      if (existing) {
        return current.map((entry) =>
          entry.product.id === product.id && entry.size === resolvedSize
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry,
        );
      }
      return [...current, { product, size: resolvedSize, quantity: 1 }];
    });
    setIsDrawerOpen(true);
  }, []);

  const updateQuantity = useCallback((productId: string, size: string, delta: number) => {
    setItems((current) =>
      current
        .map((entry) =>
          entry.product.id === productId && entry.size === size
            ? { ...entry, quantity: entry.quantity + delta }
            : entry,
        )
        .filter((entry) => entry.quantity > 0),
    );
  }, []);

  const removeItem = useCallback((productId: string, size: string) => {
    setItems((current) =>
      current.filter(
        (entry) => !(entry.product.id === productId && entry.size === size),
      ),
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const totalItems = useMemo(
    () => items.reduce((sum, entry) => sum + entry.quantity, 0),
    [items],
  );

  const subtotalInr = useMemo(
    () =>
      items.reduce(
        (sum, entry) => sum + entry.product.priceInr * entry.quantity,
        0,
      ),
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      totalItems,
      subtotalInr,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      totalItems,
      subtotalInr,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
