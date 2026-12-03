import { cookies } from 'next/headers';
import { PRESCRIPTION_ROUTES } from '@medicare/shared';

import { apiRequest } from './api';

export async function listMyPrescriptionsServer(page = 1, limit = 10) {
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();

  if (cookie.length === 0) {
    return null;
  }

  try {
    return await apiRequest(
      `${PRESCRIPTION_ROUTES.mine}?page=${page}&limit=${limit}`,
      { cookie },
    );
  } catch {
    return null;
  }
}

export async function getPrescriptionServer(id) {
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();

  if (cookie.length === 0) {
    return null;
  }

  try {
    return await apiRequest(
      `/prescriptions/${encodeURIComponent(id)}`,
      { cookie },
    );
  } catch {
    return null;
  }
}
