import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AccountPage } from '../pages/AccountPage';
import { createAuthFetchMock, TEST_USER } from './apiMock';
import { renderWithAuth } from './renderWithAuth';

beforeEach(() => {
  window.location.hash = '';
  vi.stubGlobal('fetch', createAuthFetchMock({ user: TEST_USER }));
});

describe('AccountPage', () => {
  it('shows the profile of the signed-in account', async () => {
    renderWithAuth(<AccountPage />);

    expect(await screen.findByText('ada@example.com')).toBeTruthy();
    expect(screen.getByText('Customer')).toBeTruthy();
    expect(screen.getByLabelText('Full name')).toBeTruthy();
  });

  it('asks an anonymous visitor to sign in', async () => {
    vi.stubGlobal('fetch', createAuthFetchMock({ user: null }));

    renderWithAuth(<AccountPage />);

    expect(
      await screen.findByText('Sign in to see your profile, prescriptions and orders.'),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy();
  });

  it('saves the permitted profile fields', async () => {
    renderWithAuth(<AccountPage />);

    const nameField = (await screen.findByLabelText('Full name'));

    fireEvent.change(nameField, { target: { value: 'Ada King' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Your profile has been updated.')).toBeTruthy();
  });

  it('rejects a name that is too short', async () => {
    renderWithAuth(<AccountPage />);

    const nameField = (await screen.findByLabelText('Full name'));

    fireEvent.change(nameField, { target: { value: 'A' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Enter your full name.')).toBeTruthy();
  });

  it('signs the account out', async () => {
    renderWithAuth(<AccountPage />);

    const signOut = await within(screen.getByRole('main')).findByRole('button', {
      name: 'Sign out',
    });

    fireEvent.click(signOut);

    await waitFor(() => {
      expect(window.location.hash).toBe('#/login');
    });
  });
});
