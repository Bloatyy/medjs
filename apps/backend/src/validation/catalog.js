import { z } from 'zod';

import {
  CATALOG_AVAILABILITY,
  CATALOG_AVAILABILITY_VALUES,
  CATALOG_PAGINATION,
  CATALOG_SEARCH_MAX_LENGTH,
  CATALOG_SORT_OPTIONS,
  CATALOG_SORT_VALUES,
  MEDICINE_CATEGORY_VALUES,
} from '@medicare/shared';

/**
 * Schema for the query string of the catalogue endpoint.
 *
 * Unknown parameters are stripped by Zod, invalid values fail with a
 * VALIDATION_ERROR (HTTP 400) and every numeric value is bounded so a
 * client can never request an unbounded page.
 */
export const catalogQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(CATALOG_SEARCH_MAX_LENGTH, 'The search term must be at most 120 characters long')
    .optional(),
  category: z
    .enum(MEDICINE_CATEGORY_VALUES, { error: 'Unknown catalogue category' })
    .optional(),
  availability: z
    .enum(CATALOG_AVAILABILITY_VALUES, { error: 'Unknown availability filter' })
    .default(CATALOG_AVAILABILITY.ALL),
  sort: z.enum(CATALOG_SORT_VALUES, { error: 'Unknown sort option' }).default(CATALOG_SORT_OPTIONS.NAME_ASC),
  page: z.coerce
    .number()
    .int('The page must be a whole number')
    .min(1, 'The page must be 1 or greater')
    .max(CATALOG_PAGINATION.MAX_PAGE, 'The page must be 1000 or lower')
    .default(CATALOG_PAGINATION.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int('The limit must be a whole number')
    .min(1, 'The limit must be 1 or greater')
    .max(CATALOG_PAGINATION.MAX_LIMIT, 'The limit must be 48 or lower')
    .default(CATALOG_PAGINATION.DEFAULT_LIMIT),
});

/**
 * Validates and normalises the raw query of a catalogue request.
 *
 * A ZodError is thrown for invalid input and translated into a
 * VALIDATION_ERROR response by the central error handler.
 */
export function parseCatalogQueryParams(raw) {
  const result = catalogQuerySchema.safeParse(raw);

  if (!result.success) {
    throw result.error;
  }

  const data = result.data;

  return {
    search: data.search ?? '',
    category: data.category ?? null,
    availability: data.availability,
    sort: data.sort,
    page: data.page,
    limit: data.limit,
  };
}

