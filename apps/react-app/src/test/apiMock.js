import { vi } from 'vitest';

export const TEST_USER = {
  id: '507f1f77bcf86cd799439011',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  phone: '+91 80000 00000',
  role: 'customer',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

/** Builds a minimal Response for the fetch mock. */
export function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

/** Builds an error envelope of the shared API. */
export function errorResponse(status, code, message) {
  return jsonResponse({ success: false, error: { code, message } }, status);
}

/**
 * Creates a fetch mock that speaks the authentication part of the API.
 *
 * The mock keeps the real request flow intact: the CSRF token is requested
 * first and every state-changing call carries the token in its header.
 */
export function createAuthFetchMock(options = {}) {
  let currentUser = options.user === undefined ? null : options.user;
  let reviews = [];

  const fetchMock = vi.fn(async (input, init) => {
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

    if (url.includes('/auth/login')) {
      if (options.loginError) {
        return errorResponse(
          options.loginError.status,
          options.loginError.code,
          options.loginError.message,
        );
      }

      const body = JSON.parse(String(init?.body ?? '{}'));
      const user = {
        ...(options.loginUser ?? TEST_USER),
        email: body.email ?? (options.loginUser ?? TEST_USER).email,
      };

      currentUser = user;

      return jsonResponse({ success: true, data: { user } });
    }

    if (url.includes('/reviews') && method === 'GET') {
      return jsonResponse({ success: true, data: { reviews } });
    }

    if (url.includes('/reviews') && method === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}'));
      const review = {
        id: 'review-' + (reviews.length + 1),
        authorName: 'Test C.',
        rating: body.rating,
        comment: body.comment,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      };
      reviews = [review, ...reviews];

      return jsonResponse({ success: true, data: { review } });
    }

    if (url.includes('/medicines') && method === 'GET') {
      return jsonResponse({
        success: true,
        data: {
          medicines: [
            {
              id: 'med-amox',
              slug: 'amoxycillin-500-capsules',
              name: 'Amoxycillin 500 mg Capsules',
              brand: 'DemoCare Labs',
              category: 'prescription',
              dosageForm: 'capsule',
              strength: '500 mg',
              packSize: '10 Capsules',
              price: 89,
              mrp: 120,
              stock: 42,
              requiresPrescription: true,
              isDemo: true,
              createdAt: '2026-01-01T00:00:00.000Z',
              updatedAt: '2026-01-01T00:00:00.000Z',
            },
          ],
          pagination: {
            page: 1,
            limit: 8,
            totalItems: 1,
            totalPages: 1,
          },
        },
      });
    }

    if (url.includes('/admin/overview') && method === 'GET') {
      return jsonResponse({
        success: true,
        data: {
          totalCustomers: 5,
          totalPharmacists: 2,
          activeMedicines: 24,
          lowStockMedicines: 1,
          totalOrders: 10,
          pendingOrders: 3,
          deliveredOrders: 7,
          pendingPrescriptions: 2,
        },
      });
    }

    if (url.includes('/admin/reports') && method === 'GET') {
      return jsonResponse({
        success: true,
        data: {
          ordersByStatus: {
            placed: 1,
            confirmed: 1,
            processing: 1,
            ready_for_dispatch: 0,
            shipped: 0,
            out_for_delivery: 0,
            delivered: 7,
            cancelled: 0,
          },
          revenue: { paidRevenue: 5000, unpaidCodRevenue: 1200, totalOrderValue: 6200 },
          inventorySummary: {
            totalActiveItems: 24,
            totalStockUnits: 500,
            outOfStockCount: 0,
            lowStockCount: 1,
          },
          bestSellers: [],
        },
      });
    }

    if (url.includes('/admin/users') && method === 'GET') {
      return jsonResponse({ success: true, data: { users: options.adminUsers ?? [] } });
    }

    if (url.includes('/auth/register')) {
      if (options.registerError) {
        return errorResponse(
          options.registerError.status,
          options.registerError.code,
          options.registerError.message,
        );
      }

      const body = JSON.parse(String(init?.body ?? '{}'));
      const user = {
        ...TEST_USER,
        email: body.email ?? TEST_USER.email,
        name: body.name ?? TEST_USER.name,
      };

      currentUser = user;

      return jsonResponse({ success: true, data: { user } }, 201);
    }

    if (url.includes('/users/me') && method === 'PATCH') {
      if (options.updateError) {
        return errorResponse(
          options.updateError.status,
          options.updateError.code,
          options.updateError.message,
        );
      }

      const body = JSON.parse(String(init?.body ?? '{}'));
      const user = { ...currentUser, ...body };

      currentUser = user;

      return jsonResponse({ success: true, data: { user } });
    }

    if (url.includes('/auth/logout')) {
      currentUser = null;

      return jsonResponse({ success: true, data: { loggedOut: true } });
    }

    return errorResponse(404, 'ROUTE_NOT_FOUND', 'Route not found');
  });

  return fetchMock;
}
