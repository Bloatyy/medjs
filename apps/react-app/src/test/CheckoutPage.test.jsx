import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CheckoutPage } from '../pages/CheckoutPage';
import { TEST_USER } from './apiMock';
import {
  buildCartItem,
  buildCheckoutSummary,
  createCartFetchMock,
  MOCK_ORDER_NUMBER,
} from './cartApiMock';
import { renderWithCart } from './renderWithCart';

beforeEach(() => {
  window.location.hash = '';
});

/** Fills the delivery address of the checkout form. */
function fillAddress() {
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Ada Lovelace' } });
  fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '+91 80000 00000' } });
  fireEvent.change(screen.getByLabelText('Address'), { target: { value: '12 Baker Street' } });
  fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Pune' } });
  fireEvent.change(screen.getByLabelText('State'), { target: { value: 'Maharashtra' } });
  fireEvent.change(screen.getByLabelText('Postal code'), { target: { value: '411001' } });
}

describe('CheckoutPage', () => {
  it('shows the summary the API calculated', async () => {
    vi.stubGlobal(
      'fetch',
      createCartFetchMock({
        user: TEST_USER,
        summary: buildCheckoutSummary({ items: [buildCartItem({ quantity: 2 })] }),
      }),
    );

    renderWithCart(<CheckoutPage />);

    expect(await screen.findByText('Amoxycillin 500 Capsules')).toBeTruthy();
    expect(screen.getByText('Subtotal')).toBeTruthy();
    expect(screen.getByText('Cash on delivery')).toBeTruthy();
  });

  it('asks an anonymous visitor to sign in', async () => {
    vi.stubGlobal('fetch', createCartFetchMock({ user: null }));

    renderWithCart(<CheckoutPage />);

    expect(await screen.findByText('Sign in to finish your order.')).toBeTruthy();
  });

  it('refuses the checkout to a member of staff', async () => {
    vi.stubGlobal('fetch', createCartFetchMock({ user: { ...TEST_USER, role: 'admin' } }));

    renderWithCart(<CheckoutPage />);

    expect(await screen.findByText('This area is for customers')).toBeTruthy();
  });

  it('shows the reasons why the order cannot be placed yet', async () => {
    const summary = buildCheckoutSummary({
      items: [buildCartItem()],
      issues: [
        {
          code: 'PRESCRIPTION_REQUIRED',
          message: 'The prescription of this medicine is still pending.',
          medicineId: '507f1f77bcf86cd7994390aa',
        },
      ],
      canCheckout: false,
    });

    vi.stubGlobal('fetch', createCartFetchMock({ user: TEST_USER, summary }));

    renderWithCart(<CheckoutPage />);

    expect(
      await screen.findByText('The prescription of this medicine is still pending.'),
    ).toBeTruthy();

    const submit = screen.getByRole('button', { name: 'The order cannot be placed yet' });

    expect(submit.hasAttribute('disabled')).toBe(true);
  });

  it('asks for the missing fields of the address before it sends the order', async () => {
    vi.stubGlobal(
      'fetch',
      createCartFetchMock({
        user: TEST_USER,
        summary: buildCheckoutSummary({ items: [buildCartItem()] }),
      }),
    );

    renderWithCart(<CheckoutPage />);

    const submit = await screen.findByRole('button', { name: 'Place the order' });

    fireEvent.click(submit);

    expect(await screen.findByText('Please fill in the name of the recipient.')).toBeTruthy();
  });

  it('places the order and moves to the confirmation', async () => {
    const fetchMock = createCartFetchMock({
      user: TEST_USER,
      summary: buildCheckoutSummary({ items: [buildCartItem()] }),
    });

    vi.stubGlobal('fetch', fetchMock);

    renderWithCart(<CheckoutPage />);

    const submit = await screen.findByRole('button', { name: 'Place the order' });

    fillAddress();
    fireEvent.click(submit);

    await waitFor(() => {
      expect(window.location.hash).toBe('#/order/' + MOCK_ORDER_NUMBER);
    });

    const checkoutCall = fetchMock.mock.calls.find(
      (call) => String(call[0]).includes('/checkout') && call[1]?.method === 'POST',
    );

    expect(checkoutCall).toBeTruthy();

    const body = JSON.parse(String(checkoutCall?.[1]?.body));

    expect(body.deliveryAddress.fullName).toBe('Ada Lovelace');
    expect(body.deliveryAddress.city).toBe('Pune');
    expect(body.paymentMethod).toBe('cod');
  });

  it('shows the error of the API when the order cannot be placed', async () => {
    vi.stubGlobal(
      'fetch',
      createCartFetchMock({
        user: TEST_USER,
        summary: buildCheckoutSummary({ items: [buildCartItem()] }),
        checkoutError: {
          status: 409,
          code: 'INSUFFICIENT_STOCK',
          message: 'Only 1 unit(s) of this medicine are available.',
        },
      }),
    );

    renderWithCart(<CheckoutPage />);

    const submit = await screen.findByRole('button', { name: 'Place the order' });

    fillAddress();
    fireEvent.click(submit);

    expect(await screen.findByText('Only 1 unit(s) of this medicine are available.')).toBeTruthy();
  });
});
