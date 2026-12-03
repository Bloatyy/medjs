import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { createAuthFetchMock, TEST_USER } from './apiMock';
import { renderWithAuth } from './renderWithAuth';

const ADMIN_USER = {
  ...TEST_USER,
  name: 'Site Administrator',
  email: 'admin@example.com',
  role: 'admin',
};

beforeEach(() => {
  window.location.hash = '';
});

describe('AdminDashboardPage', () => {
  it('welcomes the administrator and lists the accounts of the pharmacy', async () => {
    vi.stubGlobal(
      'fetch',
      createAuthFetchMock({ user: ADMIN_USER, adminUsers: [ADMIN_USER, TEST_USER] }),
    );

    renderWithAuth(<AdminDashboardPage />);

    expect(await screen.findByText('Site Administrator')).toBeTruthy();
    expect(screen.getByText((content) => content.includes('admin@example.com'))).toBeTruthy();
    expect(await screen.findByText('Total Customers')).toBeTruthy();
  });

  it('keeps a customer out of the administrator dashboard', async () => {
    vi.stubGlobal('fetch', createAuthFetchMock({ user: TEST_USER }));

    renderWithAuth(<AdminDashboardPage />);

    expect(await screen.findByText('Administrator access required')).toBeTruthy();
    expect(screen.queryByText('Total Customers')).toBeNull();
  });

  it('does not send the administrator into the pharmacist review queue', async () => {
    vi.stubGlobal('fetch', createAuthFetchMock({ user: ADMIN_USER }));

    renderWithAuth(<AdminDashboardPage />);

    expect(await screen.findByText('Site Administrator')).toBeTruthy();
    // The console of the administrator displays management tabs and not clinical approval queues
    expect(screen.queryByText('Prescription Review Queue')).toBeNull();
  });

  it('asks an anonymous visitor to sign in', async () => {
    vi.stubGlobal('fetch', createAuthFetchMock({ user: null }));

    renderWithAuth(<AdminDashboardPage />);

    expect(await screen.findByText('Administrator access required')).toBeTruthy();
    expect(await screen.findByText('Sign in as Administrator')).toBeTruthy();
  });
});
