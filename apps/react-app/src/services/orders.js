import { buildApiUrl, ORDER_ROUTES } from '@medicare/shared';

import { API_BASE_URL, apiRequest } from './apiClient';
import { csrfRequest } from './auth';

/**
 * The printable invoice of an order.
 *
 * It is opened as a normal browser navigation (the session cookie goes with
 * it), so the URL is built from the configured API origin instead of a
 * hard-coded localhost address.
 */
export function buildInvoiceUrl(orderNumber) {
  return buildApiUrl(
    API_BASE_URL,
    ORDER_ROUTES.customerInvoice.replace(':id', encodeURIComponent(orderNumber)),
  );
}

/** Reads a paginated list of customer orders. */
export async function getCustomerOrders(
  page = 1,
  limit = 10,
  sort = 'desc',
  signal,
) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sort,
  });

  const response = await apiRequest(
    ORDER_ROUTES.customerList + '?' + query.toString(),
    signal ? { signal } : {},
  );

  return response.data;
}

/** Reads a single customer order by ID or orderNumber. */
export async function getCustomerOrderDetail(
  idOrOrderNumber,
  signal,
) {
  const response = await apiRequest(
    '/orders/' + encodeURIComponent(idOrOrderNumber),
    signal ? { signal } : {},
  );

  return response.data.order;
}

/** Cancels a customer order. */
export async function cancelCustomerOrder(
  idOrOrderNumber,
  reason,
) {
  const response = await csrfRequest(
    '/orders/' + encodeURIComponent(idOrOrderNumber) + '/cancel',
    {
      method: 'POST',
      body: JSON.stringify({ reason }),
    },
  );

  return response.order;
}

/** Reads a paginated list of staff orders with filters. */
export async function getStaffOrders(
  options = {},
  signal,
) {
  const params = new URLSearchParams();
  if (options.page) params.set('page', String(options.page));
  if (options.limit) params.set('limit', String(options.limit));
  if (options.status) params.set('status', options.status);
  if (options.search) params.set('search', options.search);

  const response = await apiRequest(
    ORDER_ROUTES.staffList + (params.toString() ? '?' + params.toString() : ''),
    signal ? { signal } : {},
  );

  return response.data;
}

/** Staff updates order status. */
export async function updateStaffOrderStatus(
  idOrOrderNumber,
  status,
  note,
) {
  const response = await csrfRequest(
    '/staff/orders/' + encodeURIComponent(idOrOrderNumber) + '/status',
    {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    },
  );

  return response.order;
}
