import { PHARMACIST_DASHBOARD_ROUTES, PHARMACIST_ROUTES } from '@medicare/shared';

import { apiRequest, PUBLIC_API_BASE_URL } from './api';
import { ensureCsrfToken, fetchCsrfToken } from './authClient';

const BROWSER_OPTIONS = {
  baseUrl: PUBLIC_API_BASE_URL,
  credentials: 'include',
};

async function csrfRequest(path, init = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  const send = (token) => {
    headers['x-csrf-token'] = token;
    return apiRequest(path, {
      ...BROWSER_OPTIONS,
      ...init,
      headers,
    });
  };

  try {
    const token = await ensureCsrfToken();
    return await send(token);
  } catch {
    const token = await fetchCsrfToken();
    return await send(token);
  }
}

export async function getPharmacistOverviewClient() {
  return await apiRequest(PHARMACIST_DASHBOARD_ROUTES.overview, BROWSER_OPTIONS);
}

export async function listPrescriptionsClient(status) {
  const url = `${PHARMACIST_ROUTES.prescriptions}${status ? `?status=${status}` : ''}`;
  return await apiRequest(url, BROWSER_OPTIONS);
}

export async function reviewPrescriptionClient(id, decision, rejectionReason) {
  await csrfRequest(`${PHARMACIST_ROUTES.prescriptions}/${encodeURIComponent(id)}/review`, {
    method: 'PATCH',
    body: { decision, rejectionReason },
  });
}

export async function listStaffOrdersClient() {
  return await apiRequest(PHARMACIST_DASHBOARD_ROUTES.orders, BROWSER_OPTIONS);
}

export async function updateOrderStatusClient(orderId, status, note) {
  await csrfRequest(`/staff/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    body: { status, note },
  });
}
