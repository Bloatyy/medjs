import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RegisterPage } from '../pages/RegisterPage';
import { createAuthFetchMock } from './apiMock';
import { renderWithAuth } from './renderWithAuth';

beforeEach(() => {
  window.location.hash = '';
  vi.stubGlobal('fetch', createAuthFetchMock({ user: null }));
});

describe('RegisterPage', () => {
  it('shows a validation message for an empty form', async () => {
    renderWithAuth(<RegisterPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Enter your full name.')).toBeTruthy();
    expect(screen.getByText('Enter an email address.')).toBeTruthy();
  });

  it('explains a password that is too short', async () => {
    renderWithAuth(<RegisterPage />);

    fireEvent.change(screen.getByLabelText('Full name'), {
      target: { value: 'Ada Lovelace' },
    });
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'short' },
    });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'short' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText(/Use at least 12 characters/)).toBeTruthy();
  });

  it('rejects two different passwords', async () => {
    renderWithAuth(<RegisterPage />);

    fireEvent.change(screen.getByLabelText('Full name'), {
      target: { value: 'Ada Lovelace' },
    });
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct horse 1234' },
    });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'correct horse 5678' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('The two passwords do not match.')).toBeTruthy();
  });

  it('shows the error of the API when the address is already taken', async () => {
    vi.stubGlobal(
      'fetch',
      createAuthFetchMock({
        user: null,
        registerError: {
          status: 409,
          code: 'EMAIL_ALREADY_REGISTERED',
          message: 'An account with that email address already exists.',
        },
      }),
    );

    renderWithAuth(<RegisterPage />);

    fireEvent.change(screen.getByLabelText('Full name'), {
      target: { value: 'Ada Lovelace' },
    });
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct horse 1234' },
    });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'correct horse 1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText('An account with that email address already exists.'),
    ).toBeTruthy();
  });

  it('creates the account and opens the account page', async () => {
    renderWithAuth(<RegisterPage />);

    fireEvent.change(screen.getByLabelText('Full name'), {
      target: { value: 'Ada Lovelace' },
    });
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct horse 1234' },
    });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'correct horse 1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(window.location.hash).toBe('#/account');
    });
  });
});
