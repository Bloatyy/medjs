import { ADMIN_DASHBOARD_ROUTES } from '@medicare/shared';

import { apiRequest } from './apiClient';
import { csrfRequest } from './auth';

export async function getAdminOverview(signal) {
  const response = await apiRequest(
    ADMIN_DASHBOARD_ROUTES.overview,
    signal ? { signal } : {},
  );
  return response.data;
}

export async function listAdminUsers(
  options = {},
  signal,
) {
  const params = new URLSearchParams();
  if (options.page) params.set('page', String(options.page));
  if (options.limit) params.set('limit', String(options.limit));
  if (options.search) params.set('search', options.search);
  if (options.role) params.set('role', options.role);
  if (options.isActive !== undefined) params.set('isActive', String(options.isActive));

  const query = params.toString();
  const url = `${ADMIN_DASHBOARD_ROUTES.users}${query ? `?${query}` : ''}`;

  const response = await apiRequest(url, signal ? { signal } : {});
  return response.data;
}

export async function createPharmacist(input) {
  const response = await csrfRequest(
    ADMIN_DASHBOARD_ROUTES.usersCreatePharmacist,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
  return response.user;
}

export async function toggleUserStatus(id, isActive) {
  const response = await csrfRequest(ADMIN_DASHBOARD_ROUTES.userStatus(id), {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
  return response.user;
}

export async function listAdminMedicines(
  options = {},
  signal,
) {
  const params = new URLSearchParams();
  if (options.page) params.set('page', String(options.page));
  if (options.limit) params.set('limit', String(options.limit));
  if (options.search) params.set('search', options.search);
  if (options.category) params.set('category', options.category);
  if (options.lowStock) params.set('lowStock', 'true');

  const query = params.toString();
  const url = `${ADMIN_DASHBOARD_ROUTES.medicines}${query ? `?${query}` : ''}`;

  const response = await apiRequest(url, signal ? { signal } : {});
  return response.data;
}

export async function createAdminMedicine(input) {
  const response = await csrfRequest(ADMIN_DASHBOARD_ROUTES.medicines, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response.medicine;
}

export async function updateAdminMedicine(
  id,
  input,
) {
  const response = await csrfRequest(
    ADMIN_DASHBOARD_ROUTES.medicineDetail(id),
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
  );
  return response.medicine;
}

export async function updateMedicineStock(
  id,
  stock,
  price,
  mrp,
) {
  const response = await csrfRequest(
    ADMIN_DASHBOARD_ROUTES.medicineStock(id),
    {
      method: 'PATCH',
      body: JSON.stringify({ stock, price, mrp }),
    },
  );
  return response.medicine;
}

export async function toggleMedicineActive(id, isActive) {
  const response = await csrfRequest(
    ADMIN_DASHBOARD_ROUTES.medicineStatus(id),
    {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    },
  );
  return response.medicine;
}

export async function getAdminReports(signal) {
  const response = await apiRequest(
    ADMIN_DASHBOARD_ROUTES.reports,
    signal ? { signal } : {},
  );
  return response.data;
}
