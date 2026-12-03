import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthProbe } from './AuthProbe';
import { createAuthFetchMock, TEST_USER } from './apiMock';
import { renderWithAuth } from './renderWithAuth';

beforeEach(() => {
  window.location.hash = '';
  vi.stubGlobal('fetch', createAuthFetchMock({ user: TEST_USER }));
});

describe('AuthProvider', () => {
  it('restores the session from the backend on startup', async () => {
    renderWithAuth(<AuthProbe />);

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('authenticated');
    });

    expect(screen.getByTestId('auth-email').textContent).toBe(TEST_USER.email);
  });

  it('offers the sign-in page to an anonymous visitor', async () => {
    vi.stubGlobal('fetch', createAuthFetchMock({ user: null }));

    renderWithAuth(<AuthProbe />);

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('anonymous');
    });

    expect(screen.getByTestId('auth-email').textContent).toBe('anonymous');
  });

  it('reads the session from the backend instead of the browser storage', async () => {
    const fetchMock = createAuthFetchMock({ user: TEST_USER });

    vi.stubGlobal('fetch', fetchMock);

    renderWithAuth(<AuthProbe />);

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('authenticated');
    });

    const sessionCalls = fetchMock.mock.calls.filter((call) =>
      String(call[0]).includes('/auth/me'),
    );

    expect(sessionCalls.length).toBeGreaterThan(0);
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('requests the CSRF token from the prefixed API route', async () => {
    const fetchMock = createAuthFetchMock({ user: TEST_USER });

    vi.stubGlobal('fetch', fetchMock);

    renderWithAuth(<AuthProbe />);

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('authenticated');
    });

    const csrfCalls = fetchMock.mock.calls.filter((call) => String(call[0]).includes('/csrf'));

    expect(csrfCalls.length).toBeGreaterThan(0);
    expect(String(csrfCalls[0]?.[0])).toContain('/api/auth/csrf');
  });
});
