import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PrescriptionsPage } from '../pages/PrescriptionsPage';
import { TEST_USER } from './apiMock';
import { buildPrescription, createPrescriptionFetchMock } from './prescriptionApiMock';
import { renderWithAuth } from './renderWithAuth';

beforeEach(() => {
  window.location.hash = '';
});

describe('PrescriptionsPage', () => {
  it('lists the prescriptions of the customer with their status', async () => {
    vi.stubGlobal(
      'fetch',
      createPrescriptionFetchMock({
        user: TEST_USER,
        prescriptions: [
          buildPrescription({ originalFileName: 'first-scan.pdf', status: 'approved' }),
          buildPrescription({
            id: '507f1f77bcf86cd799439033',
            originalFileName: 'second-scan.pdf',
            status: 'rejected',
            rejectionReason: 'The prescription is not legible.',
          }),
        ],
      }),
    );

    renderWithAuth(<PrescriptionsPage />);

    expect(await screen.findByText('first-scan.pdf')).toBeTruthy();
    expect(screen.getByText('Approved')).toBeTruthy();
    expect(screen.getByText('The prescription is not legible.')).toBeTruthy();
  });

  it('shows the empty state when the customer has no prescriptions', async () => {
    vi.stubGlobal('fetch', createPrescriptionFetchMock({ user: TEST_USER, prescriptions: [] }));

    renderWithAuth(<PrescriptionsPage />);

    expect(await screen.findByText('No prescriptions yet')).toBeTruthy();
  });

  it('asks an anonymous visitor to sign in', async () => {
    vi.stubGlobal('fetch', createPrescriptionFetchMock({ user: null }));

    renderWithAuth(<PrescriptionsPage />);

    expect(
      await screen.findByText('Sign in to see your prescriptions and their review outcomes.'),
    ).toBeTruthy();
  });
});
