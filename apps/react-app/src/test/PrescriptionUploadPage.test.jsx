import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PrescriptionUploadPage } from '../pages/PrescriptionUploadPage';
import { TEST_USER } from './apiMock';
import { createPrescriptionFetchMock } from './prescriptionApiMock';
import { renderWithAuth } from './renderWithAuth';

beforeEach(() => {
  window.location.hash = '';
});

/** Builds a file the browser would hand to the input. */
function buildFile(name, type, size = 64) {
  return new File([new Uint8Array(size)], name, { type });
}

describe('PrescriptionUploadPage', () => {
  it('refuses a file with an unsupported extension before the upload', async () => {
    const fetchMock = createPrescriptionFetchMock({ user: TEST_USER });

    vi.stubGlobal('fetch', fetchMock);

    renderWithAuth(<PrescriptionUploadPage />);

    const input = (await screen.findByLabelText('Choose a file'));

    fireEvent.change(input, {
      target: { files: [buildFile('payload.exe', 'application/octet-stream')] },
    });

    expect(await screen.findByText(/Upload a PDF, JPEG or PNG file/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Upload prescription' }));

    expect(await screen.findByText(/Upload a PDF, JPEG or PNG file/)).toBeTruthy();
  });

  it('uploads a valid PDF and opens the new prescription', async () => {
    const fetchMock = createPrescriptionFetchMock({ user: TEST_USER });

    vi.stubGlobal('fetch', fetchMock);

    renderWithAuth(<PrescriptionUploadPage />);

    const input = (await screen.findByLabelText('Choose a file'));

    fireEvent.change(input, {
      target: { files: [buildFile('prescription.pdf', 'application/pdf')] },
    });

    expect(await screen.findByText('prescription.pdf')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Upload prescription' }));

    await waitFor(() => {
      expect(window.location.hash).toContain('/prescriptions/');
    });

    const uploadCall = fetchMock.mock.calls.find(
      (call) => String(call[0]).includes('/prescriptions') && call[1]?.method === 'POST',
    );

    expect(uploadCall).toBeTruthy();
  });

  it('shows the error of a refused upload', async () => {
    vi.stubGlobal(
      'fetch',
      createPrescriptionFetchMock({
        user: TEST_USER,
        uploadError: {
          status: 400,
          code: 'PRESCRIPTION_FILE_SIGNATURE_MISMATCH',
          message: 'The content of the uploaded file does not match its file type.',
        },
      }),
    );

    renderWithAuth(<PrescriptionUploadPage />);

    const input = (await screen.findByLabelText('Choose a file'));

    fireEvent.change(input, {
      target: { files: [buildFile('prescription.pdf', 'application/pdf')] },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Upload prescription' }));

    expect(
      await screen.findByText('The content of the uploaded file does not match its file type.'),
    ).toBeTruthy();
  });
});
