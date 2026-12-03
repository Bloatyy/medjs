import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LoginPage } from '../pages/LoginPage';
import { createAuthFetchMock, errorResponse, jsonResponse, TEST_USER } from './apiMock';
import { renderWithAuth } from './renderWithAuth';

beforeEach(() => {
  window.location.hash = '';
  vi.stubGlobal('fetch', createAuthFetchMock({ user: null }));
});

describe('LoginPage', () => {
  it('shows a validation message for an empty form', async () => {
    renderWithAuth(<LoginPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter the email address of your account.')).toBeTruthy();
    expect(screen.getByText('Enter your password.')).toBeTruthy();
  });

  it('rejects a malformed email address', async () => {
    renderWithAuth(<LoginPage />);

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'not-an-email' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct horse 1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy();
  });

  it('shows the error of the API when the credentials are wrong', async () => {
    vi.stubGlobal(
      'fetch',
      createAuthFetchMock({
        user: null,
        loginError: {
          status: 401,
          code: 'INVALID_CREDENTIALS',
          message: 'The email address or password is incorrect.',
        },
      }),
    );

    renderWithAuth(<LoginPage />);

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'wrong horse 1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('The email address or password is incorrect.')).toBeTruthy();
  });

  it('signs in and opens the account page', async () => {
    renderWithAuth(<LoginPage />);

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct horse 1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(window.location.hash).toBe('#/account');
    });
  });

  it('sends an administrator to the admin dashboard', async () => {
    vi.stubGlobal(
      'fetch',
      createAuthFetchMock({
        user: null,
        loginUser: { ...TEST_USER, email: 'admin@example.com', role: 'admin' },
      }),
    );

    renderWithAuth(<LoginPage />);

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'admin@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct horse 1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(window.location.hash).toBe('#/admin');
    });
  });

  it('sends a pharmacist to the review queue', async () => {
    vi.stubGlobal(
      'fetch',
      createAuthFetchMock({
        user: null,
        loginUser: { ...TEST_USER, email: 'grace@example.com', role: 'pharmacist' },
      }),
    );

    renderWithAuth(<LoginPage />);

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'grace@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct horse 1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(window.location.hash).toBe('#/pharmacist/prescriptions');
    });
  });

  it('disables the submit button while the request is pending', async () => {
    let releaseLogin;
    const gate = new Promise((resolve) => {
      releaseLogin = resolve;
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input) => {
        const url = String(input);

        if (url.includes('/auth/csrf')) {
          return jsonResponse({ success: true, data: { csrfToken: 'test-csrf-token' } });
        }

        if (url.includes('/auth/me')) {
          return errorResponse(401, 'AUTH_REQUIRED', 'You must be signed in to continue.');
        }

        if (url.includes('/auth/login')) {
          await gate;

          return jsonResponse({ success: true, data: { user: null } });
        }

        return jsonResponse({ success: true, data: {} });
      }),
    );

    renderWithAuth(<LoginPage />);

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct horse 1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    const button = await screen.findByRole('button', { name: 'Signing in…' });

    expect((button).disabled).toBe(true);

    releaseLogin?.();
  });
});
