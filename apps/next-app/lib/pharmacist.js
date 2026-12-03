import { cookies } from 'next/headers';
import { PHARMACIST_DASHBOARD_ROUTES } from '@medicare/shared';

import { apiRequest } from './api';

export async function getPharmacistOverviewServer() {
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();
  if (!cookie) return null;

  try {
    return await apiRequest(PHARMACIST_DASHBOARD_ROUTES.overview, { cookie });
  } catch {
    return null;
  }
}

export async function listStaffOrdersServer() {
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();
  if (!cookie) return null;

  try {
    return await apiRequest(PHARMACIST_DASHBOARD_ROUTES.orders, { cookie });
  } catch {
    return null;
  }
}
