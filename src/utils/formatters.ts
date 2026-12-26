import type { Currency } from '../types/cloudwise';

export function convertFromINR(amountINR: number, currency: Currency, usdToInr: number): number {
  if (currency === 'USD') {
    return amountINR / Math.max(usdToInr, 1);
  }
  return amountINR;
}

export function formatCurrency(
  amountINR: number,
  currency: Currency,
  usdToInr: number,
  options?: { decimals?: number; compact?: boolean }
): string {
  const value = convertFromINR(amountINR, currency, usdToInr);
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (options?.compact) {
    if (currency === 'INR') {
      if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`;
      if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)}L`;
      if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}k`;
      return `${sign}₹${abs.toFixed(0)}`;
    }
    if (abs >= 1000000) return `${sign}$${(abs / 1000000).toFixed(2)}M`;
    if (abs >= 1000) return `${sign}$${(abs / 1000).toFixed(1)}k`;
    return `${sign}$${abs.toFixed(0)}`;
  }

  const decimals = options?.decimals ?? (abs >= 1000 ? 0 : 2);
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-IN').format(Math.round(n));
}
