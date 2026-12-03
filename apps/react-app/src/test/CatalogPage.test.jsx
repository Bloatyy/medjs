import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CatalogPage } from '../pages/CatalogPage';
import { renderWithAuth } from './renderWithAuth';

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

const MEDICINE = {
  id: '507f1f77bcf86cd799439011',
  name: 'Cetirizine 10 mg Tablets',
  slug: 'cetirizine-10-tablets',
  description: 'Development demo entry for Cetirizine 10 mg Tablets.',
  brand: 'DemoCare Labs',
  category: 'prescription',
  price: 28,
  mrp: 40,
  stock: 120,
  requiresPrescription: false,
  dosageForm: 'tablet',
  strength: '10 mg',
  packSize: '10 Tablets',
  isDemo: true,
  inStock: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const PRESCRIPTION_MEDICINE = {
  ...MEDICINE,
  id: '507f1f77bcf86cd799439012',
  name: 'Amoxycillin 500 mg Capsules',
  slug: 'amoxycillin-500-capsules',
  requiresPrescription: true,
};

function catalogResponse(medicines) {
  return {
    success: true,
    data: {
      medicines,
      pagination: {
        page: 1,
        limit: 12,
        totalItems: medicines.length,
        totalPages: medicines.length === 0 ? 0 : 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
      filters: { search: null, category: null, availability: 'all', sort: 'name-asc' },
    },
    meta: { timestamp: '2026-01-01T00:00:00.000Z' },
  };
}

const CATEGORIES_RESPONSE = {
  success: true,
  data: {
    categories: [
      { slug: 'prescription', label: 'Prescription medicines', count: 5 },
      { slug: 'wellness', label: 'Vitamins & supplements', count: 5 },
    ],
    total: 2,
  },
  meta: { timestamp: '2026-01-01T00:00:00.000Z' },
};

const fetchMock = vi.fn();

beforeEach(() => {
  window.location.hash = '';
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (input) => {
    const url = String(input);

    if (url.includes('/medicines/categories')) {
      return jsonResponse(CATEGORIES_RESPONSE);
    }

    return jsonResponse(catalogResponse([MEDICINE]));
  });

  vi.stubGlobal('fetch', fetchMock);
});

describe('CatalogPage', () => {
  it('shows a loading state while the catalogue is requested', () => {
    renderWithAuth(<CatalogPage />);

    expect(screen.getByText(/loading the medicine catalogue/i)).toBeTruthy();
  });

  it('renders the medicines returned by the API', async () => {
    renderWithAuth(<CatalogPage />);

    expect(await screen.findByText('Cetirizine 10 mg Tablets')).toBeTruthy();
    expect(screen.getByText('DemoCare Labs')).toBeTruthy();
    expect(screen.getByText(/₹28/)).toBeTruthy();
    expect(screen.getByText('In stock')).toBeTruthy();
  });

  it('reveals the medicine cards that arrive after the page mounted', async () => {
    // The cards start at opacity 0 and only appear once the reveal observer
    // marks them visible. This observer reports every target as on screen.
    class ImmediateIntersectionObserver {
      callback;

      constructor(callback) {
        this.callback = callback;
      }
      observe(target) {
        this.callback(
          [{ target, isIntersecting: true }],
          this,
        );
      }
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
    // The setup stub is writable but not configurable, so it is swapped by
    // assignment rather than with vi.stubGlobal.
    const original = window.IntersectionObserver;
    window.IntersectionObserver =
      ImmediateIntersectionObserver;

    try {
      renderWithAuth(<CatalogPage />);

      const title = await screen.findByText('Cetirizine 10 mg Tablets');
      const card = title.closest('article');

      await waitFor(() => expect(card?.classList.contains('is-visible')).toBe(true));
      // A signed-out visitor also sees "Add to cart"; it opens the sign-in prompt.
      expect(
        within(card).getByRole('button', { name: /add to cart/i }),
      ).toBeTruthy();
    } finally {
      window.IntersectionObserver = original;
    }
  });

  it('marks medicines that require a prescription', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);

      if (url.includes('/medicines/categories')) {
        return jsonResponse(CATEGORIES_RESPONSE);
      }

      return jsonResponse(catalogResponse([PRESCRIPTION_MEDICINE]));
    });

    renderWithAuth(<CatalogPage />);

    expect(await screen.findByText(/prescription required/i)).toBeTruthy();
  });

  it('shows an empty state when nothing matches', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);

      if (url.includes('/medicines/categories')) {
        return jsonResponse(CATEGORIES_RESPONSE);
      }

      return jsonResponse(catalogResponse([]));
    });

    renderWithAuth(<CatalogPage />);

    expect(await screen.findByText(/no medicines match your search/i)).toBeTruthy();
  });

  it('shows an error state with a retry action and retries on demand', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);

      if (url.includes('/medicines/categories')) {
        return jsonResponse(CATEGORIES_RESPONSE);
      }

      throw new TypeError('network down');
    });

    renderWithAuth(<CatalogPage />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent ?? '').toMatch(/could not be loaded/i);

    fetchMock.mockImplementation(async (input) => {
      const url = String(input);

      if (url.includes('/medicines/categories')) {
        return jsonResponse(CATEGORIES_RESPONSE);
      }

      return jsonResponse(catalogResponse([MEDICINE]));
    });

    fireEvent.click(screen.getByRole('button', { name: /try again/i }));

    expect(await screen.findByText('Cetirizine 10 mg Tablets')).toBeTruthy();
  });

  it('requests the API with the selected category filter', async () => {
    renderWithAuth(<CatalogPage />);

    await screen.findByText('Cetirizine 10 mg Tablets');

    const select = screen.getByLabelText(/category/i);

    fireEvent.change(select, { target: { value: 'wellness' } });

    await waitFor(() => {
      const catalogueCalls = fetchMock.mock.calls.filter((call) =>
        String(call[0]).includes('/medicines?'),
      );

      expect(catalogueCalls.length).toBeGreaterThan(0);
      expect(String(catalogueCalls[catalogueCalls.length - 1]?.[0])).toContain('category=wellness');
    });
  });

  it('debounces the search term', async () => {
    renderWithAuth(<CatalogPage />);

    await screen.findByText('Cetirizine 10 mg Tablets');

    const search = screen.getByLabelText('Search medicines');

    fireEvent.change(search, { target: { value: 'ceti' } });

    await waitFor(
      () => {
        const catalogueCalls = fetchMock.mock.calls.filter((call) =>
          String(call[0]).includes('/medicines?'),
        );

        expect(catalogueCalls.length).toBeGreaterThan(0);
        expect(String(catalogueCalls[catalogueCalls.length - 1]?.[0])).toContain('search=ceti');
      },
      { timeout: 2000 },
    );
  });
});
