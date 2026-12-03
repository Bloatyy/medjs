import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrdersPage } from '../pages/OrdersPage';
import { OrderDetailsPage } from '../pages/OrderDetailsPage';
import { jsonResponse, TEST_USER } from './apiMock';
import { buildOrder } from './cartApiMock';
import { renderWithCart } from './renderWithCart';

const MOCK_ORDER = buildOrder({
  orderNumber: 'MCX-20260101-ABCD1234',
  status: 'placed',
  total: 240,
});

describe('OrdersPage and OrderDetailsPage (Module 6 React)', () => {
  beforeEach(() => {
    window.location.hash = '';
    vi.restoreAllMocks();
  });

  function setupFetchMock(user = TEST_USER) {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input) => {
        const url = String(input);
        if (url.includes('/auth/csrf')) {
          return Promise.resolve(jsonResponse({ success: true, data: { csrfToken: 'mock-csrf' } }));
        }
        if (url.includes('/auth/me')) {
          return Promise.resolve(jsonResponse({ success: true, data: { user } }));
        }
        if (url.includes('/cart')) {
          return Promise.resolve(
            jsonResponse({
              success: true,
              data: { items: [], totals: { itemCount: 0, subtotal: 0, shipping: 0, total: 0 } },
            }),
          );
        }
        if (url.includes('/orders/MCX-20260101-ABCD1234/cancel')) {
          return Promise.resolve(
            jsonResponse({
              success: true,
              data: {
                order: { ...MOCK_ORDER, status: 'cancelled', cancellationReason: 'Wrong item' },
              },
            }),
          );
        }
        if (url.includes('/orders/MCX-20260101-ABCD1234')) {
          return Promise.resolve(jsonResponse({ success: true, data: { order: MOCK_ORDER } }));
        }
        if (url.includes('/orders')) {
          return Promise.resolve(
            jsonResponse({
              success: true,
              data: {
                orders: [MOCK_ORDER],
                pagination: {
                  page: 1,
                  limit: 10,
                  total: 1,
                  totalPages: 1,
                  hasNextPage: false,
                  hasPrevPage: false,
                },
              },
            }),
          );
        }
        return Promise.resolve(jsonResponse({ success: true, data: {} }));
      }),
    );
  }

  it('renders customer order list and links to tracking', async () => {
    setupFetchMock();
    renderWithCart(<OrdersPage />);

    expect(await screen.findByRole('heading', { name: 'My Orders', level: 1 })).toBeTruthy();
    expect(await screen.findByText('MCX-20260101-ABCD1234')).toBeTruthy();
    expect(await screen.findByText('View order & tracking')).toBeTruthy();
  });

  it('renders order details, items, address, timeline and invoice access', async () => {
    setupFetchMock();
    renderWithCart(<OrderDetailsPage orderNumber="MCX-20260101-ABCD1234" />);

    expect(await screen.findByText('MCX-20260101-ABCD1234')).toBeTruthy();
    expect(await screen.findByText('Delivery Status Timeline')).toBeTruthy();
    expect(await screen.findByText('View / Print Invoice')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Cancel order' })).toBeTruthy();
  });

  it('allows customer to cancel placed order', async () => {
    setupFetchMock();
    renderWithCart(<OrderDetailsPage orderNumber="MCX-20260101-ABCD1234" />);

    const cancelBtn = await screen.findByRole('button', { name: 'Cancel order' });
    fireEvent.click(cancelBtn);

    const confirmBtn = await screen.findByRole('button', { name: 'Confirm cancellation' });
    fireEvent.click(confirmBtn);

    expect(await screen.findByText('Cancelled')).toBeTruthy();
  });
});
