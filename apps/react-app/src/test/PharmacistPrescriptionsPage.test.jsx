import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PharmacistPrescriptionsPage } from '../pages/PharmacistPrescriptionsPage';
import { TEST_USER } from './apiMock';
import { buildPrescription, createPrescriptionFetchMock } from './prescriptionApiMock';
import { renderWithAuth } from './renderWithAuth';

const ADMIN_USER = {
  ...TEST_USER,
  name: 'Alan Administrator',
  email: 'admin@example.com',
  role: 'admin',
};

beforeEach(() => {
  window.location.hash = '';
});

describe('PharmacistPrescriptionsPage', () => {
  it('shows the review queue to a pharmacist', async () => {
    vi.stubGlobal(
      'fetch',
      createPrescriptionFetchMock({
        user: { ...TEST_USER, role: 'pharmacist' },
        queue: [
          buildPrescription({
            originalFileName: 'pending-scan.pdf',
            status: 'pending',
          }),
          buildPrescription({
            id: '507f1f77bcf86cd799439044',
            originalFileName: 'approved-scan.pdf',
            status: 'approved',
          }),
        ],
      }),
    );

    renderWithAuth(<PharmacistPrescriptionsPage />);

    expect(await screen.findByText('pending-scan.pdf')).toBeTruthy();
    expect(screen.getByText('approved-scan.pdf')).toBeTruthy();
    // The customer name is part of every row of the queue, so the
    // assertion looks for at least one match instead of exactly one.
    expect(screen.getAllByText('Ada Lovelace').length).toBeGreaterThan(0);
  });

  it('keeps a customer out of the review queue', async () => {
    vi.stubGlobal(
      'fetch',
      createPrescriptionFetchMock({
        user: TEST_USER,
        queue: [buildPrescription()],
      }),
    );

    renderWithAuth(<PharmacistPrescriptionsPage />);

    expect(await screen.findByText('This area is for pharmacists')).toBeTruthy();
  });

  it('keeps an administrator out of the review queue', async () => {
    vi.stubGlobal(
      'fetch',
      createPrescriptionFetchMock({
        user: ADMIN_USER,
        queue: [buildPrescription()],
      }),
    );

    renderWithAuth(<PharmacistPrescriptionsPage />);

    expect(await screen.findByText('This area is for pharmacists')).toBeTruthy();
    expect(screen.queryByText('pending-scan.pdf')).toBeNull();
    // The navigation does not offer the review queue to an administrator.
    expect(screen.queryByText('Review queue')).toBeNull();
  });
});
