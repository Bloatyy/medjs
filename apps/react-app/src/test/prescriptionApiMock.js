import { vi } from 'vitest';

import { errorResponse, jsonResponse, TEST_USER } from './apiMock';

/** A prescription of the fixture. */
export function buildPrescription(overrides = {}) {
  return {
    id: '507f1f77bcf86cd799439011',
    userId: TEST_USER.id,
    originalFileName: 'prescription.pdf',
    mimeType: 'application/pdf',
    fileSize: 4096,
    status: 'pending',
    reviewedBy: null,
    reviewedByName: null,
    reviewedAt: null,
    rejectionReason: null,
    replacesPrescriptionId: null,
    reviews: [],
    createdAt: '2026-01-05T10:00:00.000Z',
    updatedAt: '2026-01-05T10:00:00.000Z',
    ...overrides,
  };
}

/**
 * Creates a fetch mock that speaks the authentication and the prescription
 * part of the API.
 *
 * The mock keeps the real request flow intact: the CSRF token is requested
 * first and every state-changing call carries the token in its header.
 */
export function createPrescriptionFetchMock(options = {}) {
  const currentUser = options.user === undefined ? TEST_USER : options.user;
  const prescriptions = options.prescriptions ?? [];
  const queue = options.queue ?? [];

  return vi.fn(async (input, init) => {
    const url = String(input);
    const method = (init?.method ?? 'GET').toUpperCase();

    if (url.includes('/auth/csrf')) {
      return jsonResponse({ success: true, data: { csrfToken: 'test-csrf-token' } });
    }

    if (url.includes('/auth/me')) {
      if (!currentUser) {
        return errorResponse(401, 'AUTH_REQUIRED', 'You must be signed in to continue.');
      }

      return jsonResponse({ success: true, data: { user: currentUser } });
    }

    if (url.includes('/prescriptions/me')) {
      return jsonResponse({
        success: true,
        data: {
          prescriptions,
          pagination: {
            page: 1,
            limit: 10,
            totalItems: prescriptions.length,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
          },
          filters: { status: null },
        },
      });
    }

    if (url.includes('/pharmacist/prescriptions') && method === 'GET') {
      return jsonResponse({
        success: true,
        data: {
          prescriptions: queue.map((prescription) => ({
            ...prescription,
            customer: {
              id: prescription.userId,
              name: 'Ada Lovelace',
              email: 'ada@example.com',
              phone: null,
            },
          })),
          pagination: {
            page: 1,
            limit: 10,
            totalItems: queue.length,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
          },
          filters: { status: null },
          pendingCount: queue.filter((prescription) => prescription.status === 'pending').length,
        },
      });
    }

    if (url.includes('/review') && method === 'PATCH') {
      if (options.reviewError) {
        return errorResponse(
          options.reviewError.status,
          options.reviewError.code,
          options.reviewError.message,
        );
      }

      const body = JSON.parse(String(init?.body ?? '{}'));
      const id = url.split('/prescriptions/')[1]?.split('/')[0] ?? '';
      const existing = queue.find((prescription) => prescription.id === id);

      return jsonResponse({
        success: true,
        data: {
          prescription: buildPrescription({
            ...(existing ?? {}),
            id,
            status: body.decision === 'approve' ? 'approved' : 'rejected',
            rejectionReason: body.decision === 'approve' ? null : (body.rejectionReason ?? null),
            reviewedByName: 'Grace Pharmacist',
            reviewedAt: '2026-01-06T09:00:00.000Z',
          }),
        },
      });
    }

    if (url.includes('/prescriptions/') && url.endsWith('/file')) {
      return {
        ok: true,
        status: 200,
        blob: async () => new Blob(['%PDF-1.7'], { type: 'application/pdf' }),
      };
    }

    if (url.includes('/prescriptions/') && method === 'GET') {
      const id = url.split('/prescriptions/')[1]?.split('?')[0] ?? '';
      const existing = prescriptions.find((prescription) => prescription.id === id);

      return jsonResponse({
        success: true,
        data: { prescription: existing ?? buildPrescription({ id }), customer: null },
      });
    }

    if (url.includes('/prescriptions') && method === 'POST') {
      if (options.uploadError) {
        return errorResponse(
          options.uploadError.status,
          options.uploadError.code,
          options.uploadError.message,
        );
      }

      return jsonResponse(
        {
          success: true,
          data: {
            prescription: buildPrescription({ status: options.uploadStatus ?? 'pending' }),
          },
        },
        201,
      );
    }

    return errorResponse(404, 'ROUTE_NOT_FOUND', 'Route not found');
  });
}
