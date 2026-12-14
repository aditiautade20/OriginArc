import { createContext } from 'react';
import type { CurrencyCode, CurrencyOption } from '@/types';

export interface CurrencyContextValue {
  currency: CurrencyCode;
  currentOption: CurrencyOption;
  options: CurrencyOption[];
  setCurrency: (code: CurrencyCode) => void;
  formatPrice: (priceInr: number) => string;
}

export const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);
