import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SearchBox } from '../components/layout/SearchBox';
import { jsonResponse } from './apiMock';

const SUGGESTIONS = [
  {
    id: 'm1',
    name: 'Dolo 650 Paracetamol Tablets',
    slug: 'dolo-650-paracetamol-tablets',
    brand: 'Micro Labs',
    category: 'prescription',
    dosageForm: 'tablet',
    price: 30,
    mrp: 34,
    stock: 40,
    requiresPrescription: false,
    imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600',
  },
  {
    id: 'm2',
    name: 'P-250 Paracetamol Syrup 60 ml',
    slug: 'p-250-paracetamol-syrup',
    brand: 'Apex',
    category: 'baby-care',
    dosageForm: 'syrup',
    price: 45,
    mrp: 50,
    stock: 12,
    requiresPrescription: false,
  },
];

beforeEach(() => {
  window.location.hash = '#/';
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      jsonResponse({
        success: true,
        data: {
          medicines: SUGGESTIONS,
          pagination: {
            page: 1,
            limit: 6,
            totalItems: 2,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
          },
          query: {},
        },
        meta: { timestamp: '2026-01-01T00:00:00.000Z' },
      }),
    ),
  );
});

describe('SearchBox', () => {
  it('shows popular searches while the box is empty', () => {
    render(<SearchBox />);

    fireEvent.focus(screen.getByRole('combobox'));

    expect(screen.getByText('Popular searches')).toBeTruthy();
    expect(screen.getByRole('option', { name: /Paracetamol/ })).toBeTruthy();
  });

  it('suggests matching medicines with the match highlighted', async () => {
    render(<SearchBox />);
    const input = screen.getByRole('combobox');

    fireEvent.change(input, { target: { value: 'para' } });

    expect(await screen.findByText('Micro Labs')).toBeTruthy();
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelectorAll('.mc-search__name mark')[0]?.textContent).toBe('Para');
    expect(screen.getByRole('option', { name: /See all results for “para”/ })).toBeTruthy();
    // The first result has a photo, the syrup falls back to the illustration.
    expect(screen.getByAltText('Dolo 650 Paracetamol Tablets product photo')).toBeTruthy();
  });

  it('opens the highlighted suggestion with the arrow keys and Enter', async () => {
    render(<SearchBox />);
    const input = screen.getByRole('combobox');

    fireEvent.change(input, { target: { value: 'para' } });
    await screen.findByText('Micro Labs');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toContain('-m-m2');

    fireEvent.submit(input.closest('form'));

    await waitFor(() => expect(window.location.hash).toBe('#/medicine/p-250-paracetamol-syrup'));
  });
});
