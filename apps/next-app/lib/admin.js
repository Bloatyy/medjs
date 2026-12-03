import { cookies } from 'next/headers';
import { ADMIN_DASHBOARD_ROUTES } from '@medicare/shared';

import { apiRequest } from './api';

export async function getAdminOverviewServer() {
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();
  if (!cookie) return null;

  try {
    return await apiRequest(ADMIN_DASHBOARD_ROUTES.overview, { cookie });
  } catch {
    return null;
  }
}

export async function getAdminReportsServer() {
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();
  if (!cookie) return null;

  try {
    return await apiRequest(ADMIN_DASHBOARD_ROUTES.reports, { cookie });
  } catch {
    return null;
  }
}
