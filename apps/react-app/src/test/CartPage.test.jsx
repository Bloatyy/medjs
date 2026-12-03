import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CartPage } from '../pages/CartPage';
import { TEST_USER } from './apiMock';
import { buildCartItem, CART_MEDICINE_ID, createCartFetchMock } from './cartApiMock';
import { renderWithCart } from './renderWithCart';

beforeEach(() => {
  window.location.hash = '';
});

describe('CartPage', () => {
  it('lists the lines of the cart with the totals of the API', async () => {
    vi.stubGlobal(
      'fetch',
      createCartFetchMock({
        user: TEST_USER,
        items: [buildCartItem({ quantity: 2 })],
      }),
    );

    renderWithCart(<CartPage />);

    expect(await screen.findByRole('heading', { name: 'Amoxycillin 500 Capsules' })).toBeTruthy();
    expect(screen.getByText('Prescription required')).toBeTruthy();
    expect(screen.getByText('Subtotal')).toBeTruthy();
  });

  it('shows the empty state when the customer has no medicines in the cart', async () => {
    vi.stubGlobal('fetch', createCartFetchMock({ user: TEST_USER, items: [] }));

    renderWithCart(<CartPage />);

    expect(await screen.findByText('Your cart is empty')).toBeTruthy();
  });

  it('asks an anonymous visitor to sign in', async () => {
    vi.stubGlobal('fetch', createCartFetchMock({ user: null }));

    renderWithCart(<CartPage />);

    expect(await screen.findByText('Sign in to see the cart of your account.')).toBeTruthy();
  });

  it('refuses the cart to a member of staff', async () => {
    vi.stubGlobal(
      'fetch',
      createCartFetchMock({
        user: { ...TEST_USER, role: 'pharmacist' },
      }),
    );

    renderWithCart(<CartPage />);

    expect(await screen.findByText('This area is for customers')).toBeTruthy();
  });

  it('removes a medicine from the cart and confirms it', async () => {
    vi.stubGlobal('fetch', createCartFetchMock({ user: TEST_USER, items: [buildCartItem()] }));

    renderWithCart(<CartPage />);

    const removeButton = await screen.findByRole('button', { name: 'Remove' });

    fireEvent.click(removeButton);

    expect(await screen.findByText('The medicine was removed from your cart.')).toBeTruthy();
    expect(await screen.findByText('Your cart is empty')).toBeTruthy();
  });

  it('raises the quantity of a line through the API', async () => {
    const fetchMock = createCartFetchMock({
      user: TEST_USER,
      items: [buildCartItem({ quantity: 2 })],
    });

    vi.stubGlobal('fetch', fetchMock);

    renderWithCart(<CartPage />);

    const raiseButton = await screen.findByLabelText(
      'Raise the quantity of Amoxycillin 500 Capsules',
    );

    fireEvent.click(raiseButton);

    expect(await screen.findByText('The cart was updated.')).toBeTruthy();

    const patchCall = fetchMock.mock.calls.find(
      (call) => String(call[0]).includes('/cart/items/') && call[1]?.method === 'PATCH',
    );

    expect(patchCall).toBeTruthy();
    expect(String(patchCall?.[0])).toContain(CART_MEDICINE_ID);
  });

  it('empties the whole cart', async () => {
    vi.stubGlobal('fetch', createCartFetchMock({ user: TEST_USER, items: [buildCartItem()] }));

    renderWithCart(<CartPage />);

    const clearButton = await screen.findByRole('button', { name: 'Clear the cart' });

    fireEvent.click(clearButton);

    expect(await screen.findByText('Your cart is empty now.')).toBeTruthy();
  });

  it('shows the error of the API when the cart cannot be read', async () => {
    vi.stubGlobal(
      'fetch',
      createCartFetchMock({
        user: TEST_USER,
        cartError: {
          status: 500,
          code: 'INTERNAL_ERROR',
          message: 'The cart could not be loaded.',
        },
      }),
    );

    renderWithCart(<CartPage />);

    expect(await screen.findByText('The cart could not be loaded')).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByText('The cart could not be loaded.')).toBeTruthy();
    });
  });
});
