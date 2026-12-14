import { createContext } from 'react';
import type { CartItem, SampleProduct } from '@/types';

export interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotalInr: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (product: SampleProduct, size?: string) => void;
  updateQuantity: (productId: string, size: string, delta: number) => void;
  removeItem: (productId: string, size: string) => void;
  clearCart: () => void;
}

export const CartContext = createContext<CartContextValue | undefined>(undefined);
