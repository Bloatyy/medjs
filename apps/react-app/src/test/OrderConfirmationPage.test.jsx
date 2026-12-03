import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OrderConfirmationPage } from '../pages/OrderConfirmationPage';
import { TEST_USER } from './apiMock';
import { createCartFetchMock, MOCK_ORDER_NUMBER } from './cartApiMock';
import { renderWithCart } from './renderWithCart';

beforeEach(() => {
  window.location.hash = '';
});

describe('OrderConfirmationPage', () => {
  it('shows the order that the API stored', async () => {
    vi.stubGlobal('fetch', createCartFetchMock({ user: TEST_USER }));

    const { container } = renderWithCart(<OrderConfirmationPage orderNumber={MOCK_ORDER_NUMBER} />);

    expect(await screen.findByText('Your order is confirmed')).toBeTruthy();
    expect(screen.getByText(MOCK_ORDER_NUMBER)).toBeTruthy();
    expect(screen.getByText('Amoxycillin 500 Capsules')).toBeTruthy();
    expect(container.textContent).toContain('12 Baker Street');
    expect(container.textContent).toContain('Pune');
    expect(screen.getByText('Cash on delivery')).toBeTruthy();
    expect(screen.getByText('Order placed')).toBeTruthy();
    expect(screen.getByText('Payment pending')).toBeTruthy();
  });

  it('asks an anonymous visitor to sign in', async () => {
    vi.stubGlobal('fetch', createCartFetchMock({ user: null }));

    renderWithCart(<OrderConfirmationPage orderNumber={MOCK_ORDER_NUMBER} />);

    expect(await screen.findByText('Sign in to see the order you placed.')).toBeTruthy();
  });

  it('shows the error when the order cannot be read', async () => {
    vi.stubGlobal(
      'fetch',
      createCartFetchMock({
        user: TEST_USER,
        checkoutError: {
          status: 404,
          code: 'ORDER_NOT_FOUND',
          message: 'This order does not exist.',
        },
      }),
    );

    renderWithCart(<OrderConfirmationPage orderNumber={MOCK_ORDER_NUMBER} />);

    expect(await screen.findByText('The order could not be found')).toBeTruthy();
    expect(screen.getByText('This order does not exist.')).toBeTruthy();
  });
});
