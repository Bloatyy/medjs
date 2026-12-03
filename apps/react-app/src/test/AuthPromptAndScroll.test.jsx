import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthPromptProvider } from '../auth/AuthPromptProvider';
import { AuthProvider } from '../auth/AuthProvider';
import { AddToCartButton } from '../components/cart/AddToCartButton';
import { parseHash, readReturnHash, sanitizeReturnHash } from '../router/routes';
import { useRouteScroll } from '../router/useRouteScroll';
import { createAuthFetchMock } from './apiMock';

const MEDICINE = {
  id: '507f1f77bcf86cd799439011',
  name: 'Cetirizine 10 mg Tablets',
  stock: 12,
};

beforeEach(() => {
  window.location.hash = '#/medicine/cetirizine-10';
});

describe('sign-in prompt', () => {
  it('opens a centred dialog when a visitor tries to add to the cart', async () => {
    vi.stubGlobal('fetch', createAuthFetchMock({ user: null }));

    render(
      <AuthProvider>
        <AuthPromptProvider>
          <AddToCartButton medicine={MEDICINE} />
        </AuthPromptProvider>
      </AuthProvider>,
    );

    // While the session is being checked the button is disabled; it is
    // re-rendered once the visitor is known to be anonymous.
    const button = await waitFor(() => {
      const element = screen.getByRole('button', { name: /add to cart/i });
      expect(element.disabled).toBe(false);
      return element;
    });
    fireEvent.click(button);

    const dialog = screen.getByRole('dialog', { name: 'Sign in to continue' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByText(/add Cetirizine 10 mg Tablets to your cart/)).toBeTruthy();

    // Both actions bring the visitor back to the medicine afterwards.
    const back = encodeURIComponent('#/medicine/cetirizine-10');
    expect(screen.getByRole('link', { name: 'Sign in' }).getAttribute('href')).toBe(
      '#/login?next=' + back,
    );
    expect(screen.getByRole('link', { name: 'Create an account' }).getAttribute('href')).toBe(
      '#/register?next=' + back,
    );

    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('return routes', () => {
  it('only accepts routes of this storefront', () => {
    expect(sanitizeReturnHash('#/cart')).toBe('#/cart');
    expect(sanitizeReturnHash('https://evil.example')).toBeNull();
    expect(sanitizeReturnHash('#//evil.example')).toBeNull();
    expect(sanitizeReturnHash('javascript:alert(1)')).toBeNull();
    expect(readReturnHash('#/login?next=' + encodeURIComponent('#/catalog'))).toBe('#/catalog');
    expect(readReturnHash('#/login?next=' + encodeURIComponent('//evil.example'))).toBeNull();
  });
});

describe('useRouteScroll', () => {
  function Probe({ hash }) {
    useRouteScroll(parseHash(hash));
    return null;
  }

  it('scrolls to the top on a new page but not on a filter change', () => {
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);

    const { rerender } = render(<Probe hash="#/" />);
    expect(scrollTo).not.toHaveBeenCalled();

    rerender(<Probe hash="#/catalog" />);
    expect(scrollTo).toHaveBeenCalledTimes(1);

    rerender(<Probe hash="#/catalog?category=wellness" />);
    expect(scrollTo).toHaveBeenCalledTimes(1);

    rerender(<Probe hash="#/cart" />);
    expect(scrollTo).toHaveBeenCalledTimes(2);
  });
});
