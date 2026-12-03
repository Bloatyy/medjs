import {
  CATALOG_AVAILABILITY,
  CATALOG_AVAILABILITY_VALUES,
  CATALOG_PAGINATION,
  CATALOG_SEARCH_MAX_LENGTH,
  CATALOG_SORT_OPTIONS,
  CATALOG_SORT_VALUES,
  LOW_STOCK_THRESHOLD,
  MEDICINE_CATEGORY_VALUES,
} from '../constants/catalog.js';

/** Characters that are meaningful inside a regular expression. */
const REGEXP_SPECIAL_CHARACTERS = /[{}*+?^$()|[\]\\]/g;

/**
 * Escapes every regular-expression metacharacter in the given value.
 *
 * User supplied search terms are always escaped before they reach a MongoDB
 * regex filter, so a query such as a dot-star sequence can never turn into a
 * wildcard that scans the whole collection.
 */
export function escapeRegExp(value) {
  return value.replace(REGEXP_SPECIAL_CHARACTERS, '\\$&');
}

/** Converts free text into a URL safe slug. */
export function slugify(value) {
  return value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

/** Returns true when the value is one of the controlled category values. */
export function isMedicineCategory(value) {
  return (
    typeof value === 'string' && (MEDICINE_CATEGORY_VALUES).includes(value)
  );
}

/** Returns true when the value is one of the controlled availability values. */
export function isCatalogAvailability(value) {
  return (
    typeof value === 'string' && (CATALOG_AVAILABILITY_VALUES).includes(value)
  );
}

/** Returns true when the value is one of the controlled sort options. */
export function isCatalogSort(value) {
  return typeof value === 'string' && (CATALOG_SORT_VALUES).includes(value);
}

/** Clamps a number into the [min, max] range, falling back to the default. */
function clampInt(value, min, max, fallback) {
  if (!Number.isFinite(value)) {
    return fallback;
  }

  const rounded = Math.trunc(value);

  if (rounded < min) {
    return min;
  }

  if (rounded > max) {
    return max;
  }

  return rounded;
}

/**
 * Normalises raw catalogue query parameters.
 *
 * Unknown or malformed values fall back to the documented defaults instead
 * of throwing, so a hand-edited URL can never break the storefront. The API
 * is strict and rejects the same input with a 400 response.
 */
export function normalizeCatalogQuery(params = {}) {
  const search =
    typeof params.search === 'string' ? params.search.trim().slice(0, CATALOG_SEARCH_MAX_LENGTH) : '';

  return {
    search,
    category: isMedicineCategory(params.category) ? params.category : null,
    availability: isCatalogAvailability(params.availability)
      ? params.availability
      : CATALOG_AVAILABILITY.ALL,
    sort: isCatalogSort(params.sort) ? params.sort : CATALOG_SORT_OPTIONS.NAME_ASC,
    page: clampInt(params.page ?? CATALOG_PAGINATION.DEFAULT_PAGE, 1, CATALOG_PAGINATION.MAX_PAGE, 1),
    limit: clampInt(
      params.limit ?? CATALOG_PAGINATION.DEFAULT_LIMIT,
      1,
      CATALOG_PAGINATION.MAX_LIMIT,
      CATALOG_PAGINATION.DEFAULT_LIMIT,
    ),
  };
}

/**
 * Reads catalogue parameters from a plain record (URL search params or the
 * Next.js searchParams object) and normalises them.
 */
export function parseCatalogQuery(
  record = {},
) {
  const first = (value) =>
    Array.isArray(value) ? value[0] : value;

  const toNumber = (value) => {
    if (value === undefined || value.trim() === '') {
      return undefined;
    }

    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : undefined;
  };

  return normalizeCatalogQuery({
    search: first(record.search),
    category: first(record.category),
    availability: first(record.availability),
    sort: first(record.sort),
    page: toNumber(first(record.page)),
    limit: toNumber(first(record.limit)),
  });
}

/**
 * Serialises a catalogue query into a plain parameter record.
 *
 * Values equal to the documented default are omitted, which keeps the
 * catalogue URL short and shareable. A record is used instead of
 * URLSearchParams so the shared package stays free of DOM typings.
 */
export function catalogQueryToParams(params = {}) {
  const query = normalizeCatalogQuery(params);
  const searchParams = {};

  if (query.search) {
    searchParams.search = query.search;
  }

  if (query.category) {
    searchParams.category = query.category;
  }

  if (query.availability !== CATALOG_AVAILABILITY.ALL) {
    searchParams.availability = query.availability;
  }

  if (query.sort !== CATALOG_SORT_OPTIONS.NAME_ASC) {
    searchParams.sort = query.sort;
  }

  if (query.page !== CATALOG_PAGINATION.DEFAULT_PAGE) {
    searchParams.page = String(query.page);
  }

  if (query.limit !== CATALOG_PAGINATION.DEFAULT_LIMIT) {
    searchParams.limit = String(query.limit);
  }

  return searchParams;
}

/**
 * Serialises a catalogue query into a query string with a leading question
 * mark, or an empty string when no filter is active.
 */
export function catalogQueryToString(params = {}) {
  const searchParams = catalogQueryToParams(params);
  const queryString = Object.entries(searchParams)
    .map(([key, value]) => key + '=' + encodeURIComponent(value))
    .join('&');

  return queryString ? '?' + queryString : '';
}

/** Returns true when any filter other than the default sort is active. */
export function hasActiveCatalogFilters(params = {}) {
  const query = normalizeCatalogQuery(params);

  return Boolean(
    query.search ||
      query.category ||
      query.availability !== CATALOG_AVAILABILITY.ALL ||
      query.sort !== CATALOG_SORT_OPTIONS.NAME_ASC,
  );
}

/** Availability bucket for a given stock level. */
export function getStockStatus(stock) {
  if (!Number.isFinite(stock) || stock <= 0) {
    return 'out-of-stock';
  }

  if (stock <= LOW_STOCK_THRESHOLD) {
    return 'low-stock';
  }

  return 'in-stock';
}

/** Short, human readable stock label used on cards and detail pages. */
export function getStockLabel(stock) {
  const status = getStockStatus(stock);

  if (status === 'out-of-stock') {
    return 'Out of stock';
  }

  if (status === 'low-stock') {
    return 'Only ' + stock + ' left';
  }

  return 'In stock';
}

/** Discount percentage of a medicine, or null when there is no discount. */
export function getDiscountPercent(price, mrp) {
  if (!Number.isFinite(price) || !Number.isFinite(mrp) || mrp <= 0 || mrp <= price) {
    return null;
  }

  return Math.round(((mrp - price) / mrp) * 100);
}
