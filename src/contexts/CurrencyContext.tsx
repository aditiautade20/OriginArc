import { useCallback, useMemo, useState, type ReactNode } from 'react';
import type { CurrencyCode, CurrencyOption } from '@/types';
import { CurrencyContext } from './currencyContextStore';

const CURRENCY_OPTIONS: CurrencyOption[] = [
  {
    code: 'INR',
    symbol: '₹',
    label: 'INR (₹)',
    region: 'India',
    locale: 'en-IN',
    rateFromInr: 1,
  },
  {
    code: 'USD',
    symbol: '$',
    label: 'USD ($)',
    region: 'United States',
    locale: 'en-US',
    rateFromInr: 1 / 84.5,
  },
  {
    code: 'EUR',
    symbol: '€',
    label: 'EUR (€)',
    region: 'Europe',
    locale: 'en-IE',
    rateFromInr: 0.92 / 84.5,
  },
  {
    code: 'GBP',
    symbol: '£',
    label: 'GBP (£)',
    region: 'United Kingdom',
    locale: 'en-GB',
    rateFromInr: 0.79 / 84.5,
  },
  {
    code: 'CHF',
    symbol: 'CHF',
    label: 'CHF',
    region: 'Switzerland',
    locale: 'de-CH',
    rateFromInr: 0.88 / 84.5,
  },
];

/**
 * Defaults strictly to Indian Rupees (INR, ₹, en-IN) across OriginArc.
 */
export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState<CurrencyCode>('INR');

  const currentOption = useMemo(
    () => CURRENCY_OPTIONS.find((item) => item.code === currency) ?? CURRENCY_OPTIONS[0],
    [currency],
  );

  const formatPrice = useCallback(
    (priceInr: number) => {
      const converted = priceInr * currentOption.rateFromInr;
      return new Intl.NumberFormat(currentOption.locale, {
        style: 'currency',
        currency: currentOption.code,
        maximumFractionDigits: currentOption.code === 'INR' ? 0 : 2,
      }).format(converted);
    },
    [currentOption],
  );

  const value = useMemo(
    () => ({
      currency,
      currentOption,
      options: CURRENCY_OPTIONS,
      setCurrency,
      formatPrice,
    }),
    [currency, currentOption, formatPrice],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}
