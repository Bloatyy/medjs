import { describe, expect, it } from 'vitest';

import { CATALOG_SORT_OPTIONS } from '@medicare/shared';

import { buildCatalogFilter, buildCatalogSkipAndLimit, buildCatalogSort } from '../src/services/catalogQuery.js';
import { parseCatalogQueryParams } from '../src/validation/catalog.js';

describe('buildCatalogFilter', () => {
  it('only returns active medicines by default', () => {
    const filter = buildCatalogFilter(parseCatalogQueryParams({}));

    expect(filter.isActive).toBe(true);
    expect(filter.category).toBeUndefined();
    expect(filter.stock).toBeUndefined();
    expect(filter.$or).toBeUndefined();
  });

  it('matches the name and the brand case-insensitively', () => {
    const filter = buildCatalogFilter(parseCatalogQueryParams({ search: 'ceti' }));

    expect(filter.$or).toHaveLength(2);
    const [name, brand] = filter.$or ?? [];

    expect(name?.name).toBeInstanceOf(RegExp);
    expect(name?.name?.flags).toContain('i');
    expect(brand?.brand).toBeInstanceOf(RegExp);
  });

  it('escapes regular expression metacharacters in the search term', () => {
    const filter = buildCatalogFilter(parseCatalogQueryParams({ search: '.*' }));

    const pattern = filter.$or?.[0]?.name;

    expect(pattern).toBeInstanceOf(RegExp);
    // The term is matched literally, so the wildcard never scans the
    // collection and only a medicine that really contains the characters
    // is returned.
    expect(pattern?.test('Amoxycillin 500 mg Capsules')).toBe(false);
    expect(pattern?.test('.*')).toBe(true);
  });

  it('filters by category', () => {
    const filter = buildCatalogFilter(parseCatalogQueryParams({ category: 'wellness' }));

    expect(filter.category).toBe('wellness');
  });

  it('filters by availability', () => {
    const filter = buildCatalogFilter(parseCatalogQueryParams({ availability: 'in-stock' }));

    expect(filter.stock).toEqual({ $gt: 0 });
  });
});

describe('buildCatalogSort', () => {
  it('maps every supported sort option onto a fixed specification', () => {
    expect(buildCatalogSort(CATALOG_SORT_OPTIONS.NAME_ASC)).toEqual({ name: 1, _id: 1 });
    expect(buildCatalogSort(CATALOG_SORT_OPTIONS.PRICE_ASC)).toEqual({ price: 1, name: 1 });
    expect(buildCatalogSort(CATALOG_SORT_OPTIONS.PRICE_DESC)).toEqual({ price: -1, name: 1 });
    expect(buildCatalogSort(CATALOG_SORT_OPTIONS.NEWEST)).toEqual({ createdAt: -1, _id: -1 });
  });
});

describe('buildCatalogSkipAndLimit', () => {
  it('turns the page into an offset', () => {
    expect(buildCatalogSkipAndLimit(parseCatalogQueryParams({ page: 3, limit: 10 }))).toEqual({
      skip: 20,
      limit: 10,
    });
  });
});

describe('parseCatalogQueryParams', () => {
  it('applies the documented defaults', () => {
    const query = parseCatalogQueryParams({});

    expect(query).toEqual({
      search: '',
      category: null,
      availability: 'all',
      sort: 'name-asc',
      page: 1,
      limit: 12,
    });
  });

  it('trims the search term', () => {
    expect(parseCatalogQueryParams({ search: '  aspirin  ' }).search).toBe('aspirin');
  });

  it('rejects an unknown category', () => {
    expect(() => parseCatalogQueryParams({ category: 'not-a-category' })).toThrow();
  });

  it('rejects an unknown sort option', () => {
    expect(() => parseCatalogQueryParams({ sort: 'drop-table' })).toThrow();
  });

  it('rejects a page that is not a positive whole number', () => {
    expect(() => parseCatalogQueryParams({ page: 'abc' })).toThrow();
    expect(() => parseCatalogQueryParams({ page: '0' })).toThrow();
    expect(() => parseCatalogQueryParams({ page: '1.5' })).toThrow();
  });

  it('rejects a page size above the maximum', () => {
    expect(() => parseCatalogQueryParams({ limit: '500' })).toThrow();
    expect(() => parseCatalogQueryParams({ limit: '-1' })).toThrow();
  });

  it('ignores unknown parameters', () => {
    const query = parseCatalogQueryParams({ search: 'x', injected: { $ne: null } });

    expect(query.search).toBe('x');
    expect(Object.keys(query)).not.toContain('injected');
  });
});

