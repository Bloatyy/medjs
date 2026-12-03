import {
  buildApiUrl,
  CSRF_HEADER_NAME,
  PRESCRIPTION_ROUTES,
  PRESCRIPTION_UPLOAD_FIELD_NAME,
} from '@medicare/shared';

import { apiRequest, PUBLIC_API_BASE_URL } from './api';
import { ensureCsrfToken, fetchCsrfToken } from './authClient';

const BROWSER_OPTIONS = {
  baseUrl: PUBLIC_API_BASE_URL,
  credentials: 'include',
};

export async function uploadPrescriptionClient(
  file,
  replacesPrescriptionId,
) {
  const form = new FormData();
  form.append(PRESCRIPTION_UPLOAD_FIELD_NAME, file, file.name);

  if (replacesPrescriptionId) {
    form.append('replacesPrescriptionId', replacesPrescriptionId);
  }

  const send = (token) => {
    return fetch(buildApiUrl(PUBLIC_API_BASE_URL, PRESCRIPTION_ROUTES.collection), {
      method: 'POST',
      credentials: 'include',
      headers: {
        [CSRF_HEADER_NAME]: token,
      },
      body: form,
    }).then(async (res) => {
      if (!res.ok) {
        const text = await res.text();
        let message = 'Upload failed';
        try {
          const json = JSON.parse(text);
          message = json.message || json.error?.message || message;
        } catch {
          // ignore parse error and keep fallback message
        }
        throw new Error(message);
      }
      return res.json();
    });
  };

  try {
    const token = await ensureCsrfToken();
    const result = await send(token);
    return result.data.prescription;
  } catch {
    const token = await fetchCsrfToken();
    const result = await send(token);
    return result.data.prescription;
  }
}

export async function listMyPrescriptionsClient(page = 1, limit = 10) {
  return await apiRequest(
    `${PRESCRIPTION_ROUTES.mine}?page=${page}&limit=${limit}`,
    BROWSER_OPTIONS,
  );
}

export async function getPrescriptionClient(id) {
  return await apiRequest(
    `/prescriptions/${encodeURIComponent(id)}`,
    BROWSER_OPTIONS,
  );
}
