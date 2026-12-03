import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CheckoutSteps } from '../components/cart/CheckoutSteps';
import { ReorderButton } from '../components/orders/ReorderButton';
import { CartPage } from '../pages/CartPage';
import * as cartService from '../services/cart';
import { ToastProvider } from '../toast/ToastProvider';
import { TEST_USER } from './apiMock';
import { buildCartItem, buildCartPayload, createCartFetchMock } from './cartApiMock';
import { renderWithCart } from './renderWithCart';

const ORDER_ITEMS = [
  {
    medicineId: 'a1',
    name: 'Cetirizine 10 mg Tablets',
    brand: 'DemoCare Labs',
    slug: 'cetirizine-10',
    price: 28,
    quantity: 2,
    lineTotal: 56,
    requiresPrescription: false,
    prescriptionId: null,
  },
  {
    medicineId: 'b2',
    name: 'Retired Syrup',
    brand: 'DemoCare Labs',
    slug: 'retired-syrup',
    price: 90,
    quantity: 1,
    lineTotal: 90,
    requiresPrescription: false,
    prescriptionId: null,
  },
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('CheckoutSteps', () => {
  it('marks the finished steps and the current one', () => {
    render(<CheckoutSteps current={2} />);

    expect(screen.getByText('(completed)')).toBeTruthy();
    const current = screen.getByText('Delivery & payment').closest('li');
    expect(current?.getAttribute('aria-current')).toBe('step');
  });
});

describe('ReorderButton', () => {
  it('adds what it can and names the medicines that are unavailable', async () => {
    vi.spyOn(cartService, 'reorderItems').mockResolvedValue({
      cart: buildCartPayload([buildCartItem()]),
      skipped: [{ name: 'Retired Syrup', reason: 'This medicine is out of stock.' }],
    });

    render(
      <ToastProvider>
        <ReorderButton items={ORDER_ITEMS} />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Order again' }));

    expect(await screen.findByText('1 medicine added to your cart')).toBeTruthy();
    expect(screen.getByText('Unavailable: Retired Syrup')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'View cart' }).getAttribute('href')).toBe('#/cart');
  });

  it('reports an error when nothing could be added', async () => {
    vi.spyOn(cartService, 'reorderItems').mockResolvedValue({
      cart: null,
      skipped: ORDER_ITEMS.map((item) => ({ name: item.name, reason: 'Out of stock.' })),
    });

    render(
      <ToastProvider>
        <ReorderButton items={ORDER_ITEMS} />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Order again' }));

    expect(await screen.findByText('Nothing could be added')).toBeTruthy();
  });
});

describe('CartPage journey', () => {
  it('shows the checkout progress and the prescription notice', async () => {
    vi.stubGlobal(
      'fetch',
      createCartFetchMock({
        user: TEST_USER,
        items: [buildCartItem({ requiresPrescription: true })],
      }),
    );

    renderWithCart(<CartPage />);

    expect(await screen.findByText('Some medicines need a prescription')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Checkout progress' })).toBeTruthy();
  });
});
