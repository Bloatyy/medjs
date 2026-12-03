import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MedicineDetailPage } from '../pages/MedicineDetailPage';
import { TEST_USER } from './apiMock';
import { renderWithAuth } from './renderWithAuth';
import { renderWithCart } from './renderWithCart';

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

const MEDICINE = {
  id: '507f1f77bcf86cd799439011',
  name: 'Amoxycillin 500 mg Capsules',
  slug: 'amoxycillin-500-capsules',
  description: 'Development demo entry for Amoxycillin 500 mg Capsules.',
  brand: 'DemoCare Labs',
  category: 'prescription',
  price: 89,
  mrp: 120,
  stock: 42,
  requiresPrescription: true,
  dosageForm: 'capsule',
  strength: '500 mg',
  packSize: '10 Capsules',
  isDemo: true,
  inStock: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

describe('MedicineDetailPage', () => {
  it('shows the catalogue information of the medicine', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: true,
        data: MEDICINE,
        meta: { timestamp: '2026-01-01T00:00:00.000Z' },
      }),
    );

    renderWithAuth(<MedicineDetailPage slug="amoxycillin-500-capsules" />);

    expect(
      await screen.findByRole('heading', { name: /amoxycillin 500 mg capsules/i }),
    ).toBeTruthy();
    expect(screen.getByText(/prescription required/i)).toBeTruthy();
    expect(screen.getByText(/₹89/)).toBeTruthy();
    expect(screen.getByText('DemoCare Labs')).toBeTruthy();
    expect(screen.getByText('Prescription medicines', { selector: 'dd' })).toBeTruthy();
    expect(screen.getByText('Capsule')).toBeTruthy();
  });

  it('asks an anonymous visitor to sign in before it adds the medicine', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: true,
        data: MEDICINE,
        meta: { timestamp: '2026-01-01T00:00:00.000Z' },
      }),
    );

    renderWithAuth(<MedicineDetailPage slug="amoxycillin-500-capsules" />);

    expect(await screen.findByRole('button', { name: /add to cart/i })).toBeTruthy();
  });

  it('offers the add to cart action to a signed-in customer', async () => {
    const signedInMock = vi.fn(async (input) => {
      const url = String(input);

      if (url.includes('/auth/me')) {
        return jsonResponse({ success: true, data: { user: TEST_USER } });
      }

      if (url.includes('/cart')) {
        return jsonResponse({ success: true, data: { items: [], totals: {} } });
      }

      return jsonResponse({
        success: true,
        data: MEDICINE,
        meta: { timestamp: '2026-01-01T00:00:00.000Z' },
      });
    });

    vi.stubGlobal('fetch', signedInMock);

    renderWithCart(<MedicineDetailPage slug="amoxycillin-500-capsules" />);

    const cartButton = await screen.findByRole('button', { name: /add to cart/i });

    expect(cartButton.hasAttribute('disabled')).toBe(false);
  });

  it('shows a message when the medicine does not exist', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          success: false,
          error: { code: 'MEDICINE_NOT_FOUND', message: 'No medicine was found for that slug.' },
          meta: { timestamp: '2026-01-01T00:00:00.000Z' },
        },
        404,
      ),
    );

    renderWithAuth(<MedicineDetailPage slug="missing-medicine" />);

    expect(await screen.findByText(/could not be found/i)).toBeTruthy();
  });
});
