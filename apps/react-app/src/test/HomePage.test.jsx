import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { HomePage } from '../pages/HomePage';
import { createAuthFetchMock, TEST_USER } from './apiMock';
import { renderWithAuth } from './renderWithAuth';

beforeEach(() => {
  vi.stubGlobal('fetch', createAuthFetchMock({ user: null }));
});

describe('HomePage', () => {
  it('renders the MediCare+ wordmark and the hero headline', () => {
    renderWithAuth(<HomePage />);

    expect(screen.getAllByText(/MediCare/i).length).toBeGreaterThan(0);
    expect(
      screen.getByRole('heading', { level: 1, name: /your health, delivered with care/i }),
    ).toBeTruthy();
  });

  it('renders the category and featured product sections', async () => {
    renderWithAuth(<HomePage />);

    expect(screen.getByRole('heading', { name: /everything your family needs/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /popular medicines/i })).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText(/amoxycillin 500 mg capsules/i)).toBeTruthy();
    });
  });

  it('offers add to cart actions on featured medicines', async () => {
    renderWithAuth(<HomePage />);

    await waitFor(() => {
      const cartButtons = screen.getAllByRole('button', { name: /add to cart/i });
      expect(cartButtons.length).toBeGreaterThan(0);
    });
  });

  it('exposes the primary navigation', () => {
    renderWithAuth(<HomePage />);

    const nav = screen.getByRole('navigation', { name: /primary/i });
    expect(nav).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Shop' }).length).toBeGreaterThan(0);
  });

  it('offers the sign-in entry to an anonymous visitor', async () => {
    renderWithAuth(<HomePage />);

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Sign in to your MediCare+ account' })).toBeTruthy();
    });
  });

  it('shows the account entry and the sign-out action to a signed-in visitor', async () => {
    vi.stubGlobal('fetch', createAuthFetchMock({ user: TEST_USER }));

    renderWithAuth(<HomePage />);

    // The account and sign-out actions live in the account menu.
    const trigger = await screen.findByRole('button', { name: /^Account menu for / });

    fireEvent.click(trigger);

    expect(screen.getByRole('link', { name: 'Account' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
  });

  it('asks an anonymous visitor to sign in before writing a review', async () => {
    renderWithAuth(<HomePage />);

    expect(await screen.findByRole('button', { name: 'Sign in to write a review' })).toBeTruthy();
    expect(screen.queryByLabelText('Your review')).toBeNull();
  });

  it('lets a signed-in customer post a review that replaces a sample card', async () => {
    vi.stubGlobal('fetch', createAuthFetchMock({ user: TEST_USER }));

    renderWithAuth(<HomePage />);

    // The row starts with the three sample testimonials and no open form.
    expect(screen.getAllByText('Sample customer')).toHaveLength(3);
    expect(screen.queryByLabelText('Your review')).toBeNull();

    fireEvent.click(await screen.findByRole('button', { name: 'Write a review' }));
    const textarea = screen.getByLabelText('Your review');

    fireEvent.click(screen.getByLabelText('4 stars'));
    fireEvent.change(textarea, { target: { value: 'Fast delivery and friendly pharmacist.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post review' }));

    expect(await screen.findByText('Thank you! Your review is now live.')).toBeTruthy();
    expect(screen.getByText('Fast delivery and friendly pharmacist.')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Rated 4 out of 5' })).toBeTruthy();
    // Still one row of three: the real review took the place of a sample.
    expect(screen.getAllByText('Sample customer')).toHaveLength(2);
    expect(screen.queryByLabelText('Your review')).toBeNull();
  });
});
