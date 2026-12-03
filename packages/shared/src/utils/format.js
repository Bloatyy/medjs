import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from '../constants/app.js';

/** Formats a number as an Indian Rupee amount, e.g. `₹499`. */
export function formatCurrency(
  value,
  currency = DEFAULT_CURRENCY,
  locale = DEFAULT_LOCALE,
) {
  if (!Number.isFinite(value)) {
    return '—';
  }

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

/** Formats large numbers in a compact way, e.g. `1.2L`. */
export function formatCompactNumber(value, locale = DEFAULT_LOCALE) {
  if (!Number.isFinite(value)) {
    return '—';
  }

  return new Intl.NumberFormat(locale, {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

/** Formats a duration in seconds as `1h 2m 3s`. */
export function formatUptime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0s';
  }

  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainingSeconds = total % 60;

  const parts = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (hours > 0 || minutes > 0) parts.push(`${minutes}m`);
  parts.push(`${remainingSeconds}s`);

  return parts.join(' ');
}
