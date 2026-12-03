import { ADMIN_DASHBOARD_ROUTES } from '@medicare/shared';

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

export async function getAdminOverviewClient() {
  return await apiRequest(ADMIN_DASHBOARD_ROUTES.overview, BROWSER_OPTIONS);
}

export async function listAdminUsersClient(options = {}) {
  const params = new URLSearchParams();
  if (options.page) params.set('page', String(options.page));
  if (options.limit) params.set('limit', String(options.limit));
  if (options.search) params.set('search', options.search);
  if (options.role) params.set('role', options.role);
  if (options.isActive !== undefined) params.set('isActive', String(options.isActive));

  const query = params.toString();
  return await apiRequest(
    `${ADMIN_DASHBOARD_ROUTES.users}${query ? `?${query}` : ''}`,
    BROWSER_OPTIONS,
  );
}

export async function createPharmacistClient(input) {
  const res = await csrfRequest(ADMIN_DASHBOARD_ROUTES.usersCreatePharmacist, {
    method: 'POST',
    body: input,
  });
  return res.user;
}

export async function toggleUserStatusClient(id, isActive) {
  const res = await csrfRequest(ADMIN_DASHBOARD_ROUTES.userStatus(id), {
    method: 'PATCH',
    body: { isActive },
  });
  return res.user;
}

export async function listAdminMedicinesClient(options = {}) {
  const params = new URLSearchParams();
  if (options.page) params.set('page', String(options.page));
  if (options.limit) params.set('limit', String(options.limit));
  if (options.search) params.set('search', options.search);
  if (options.category) params.set('category', options.category);
  if (options.lowStock) params.set('lowStock', 'true');

  const query = params.toString();
  return await apiRequest(
    `${ADMIN_DASHBOARD_ROUTES.medicines}${query ? `?${query}` : ''}`,
    BROWSER_OPTIONS,
  );
}

export async function createAdminMedicineClient(input) {
  const res = await csrfRequest(ADMIN_DASHBOARD_ROUTES.medicines, {
    method: 'POST',
    body: input,
  });
  return res.medicine;
}

export async function updateMedicineStockClient(id, stock, price, mrp) {
  const res = await csrfRequest(ADMIN_DASHBOARD_ROUTES.medicineStock(id), {
    method: 'PATCH',
    body: { stock, price, mrp },
  });
  return res.medicine;
}

export async function toggleMedicineActiveClient(id, isActive) {
  const res = await csrfRequest(ADMIN_DASHBOARD_ROUTES.medicineStatus(id), {
    method: 'PATCH',
    body: { isActive },
  });
  return res.medicine;
}

export async function getAdminReportsClient() {
  return await apiRequest(ADMIN_DASHBOARD_ROUTES.reports, BROWSER_OPTIONS);
}
