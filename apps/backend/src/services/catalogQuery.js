import { CATALOG_AVAILABILITY, CATALOG_SORT_OPTIONS, escapeRegExp } from '@medicare/shared';

/**
 * Builds the MongoDB filter for a catalogue request.
 *
 * Only the fields of a normalised query are considered — the client never
 * supplies a filter object, so no arbitrary query operators can reach the
 * database.
 */
export function buildCatalogFilter(query) {
  const filter = { isActive: true };

  if (query.search) {
    // The search term is escaped first, so it is always matched literally.
    const pattern = new RegExp(escapeRegExp(query.search), 'i');
    filter.$or = [{ name: pattern }, { brand: pattern }];
  }

  if (query.category) {
    filter.category = query.category;
  }

  if (query.availability === CATALOG_AVAILABILITY.IN_STOCK) {
    filter.stock = { $gt: 0 };
  }

  return filter;
}

/**
 * Maps a sort option onto a fixed sort specification.
 *
 * The mapping is an allow-list: a client can never pass its own sort object
 * to the database.
 */
export function buildCatalogSort(sort) {
  switch (sort) {
    case CATALOG_SORT_OPTIONS.PRICE_ASC:
      return { price: 1, name: 1 };
    case CATALOG_SORT_OPTIONS.PRICE_DESC:
      return { price: -1, name: 1 };
    case CATALOG_SORT_OPTIONS.NEWEST:
      return { createdAt: -1, _id: -1 };
    case CATALOG_SORT_OPTIONS.NAME_ASC:
    default:
      return { name: 1, _id: 1 };
  }
}

/** Offset and page size for a normalised query. */
export function buildCatalogSkipAndLimit(query) {
  return {
    skip: (query.page - 1) * query.limit,
    limit: query.limit,
  };
}

