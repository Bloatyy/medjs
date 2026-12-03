import { z } from 'zod';

import {
  ORDER_PAGINATION,
  ORDER_STATUS_VALUES,
} from '@medicare/shared';

/** Query parameters for customer orders listing. */
export const customerOrderListQuerySchema = z.object({
  page: z.coerce
    .number()
    .int('The page must be a whole number')
    .min(1, 'The page must be 1 or greater')
    .max(ORDER_PAGINATION.MAX_PAGE, 'The page must be 1000 or lower')
    .default(ORDER_PAGINATION.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int('The limit must be a whole number')
    .min(1, 'The limit must be 1 or greater')
    .max(ORDER_PAGINATION.MAX_LIMIT, 'The limit must be 50 or lower')
    .default(ORDER_PAGINATION.DEFAULT_LIMIT),
  sort: z.enum(['asc', 'desc']).default('desc'),
});

/** Query parameters for staff orders listing. */
export const staffOrderListQuerySchema = z.object({
  page: z.coerce
    .number()
    .int('The page must be a whole number')
    .min(1, 'The page must be 1 or greater')
    .max(ORDER_PAGINATION.MAX_PAGE, 'The page must be 1000 or lower')
    .default(ORDER_PAGINATION.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int('The limit must be a whole number')
    .min(1, 'The limit must be 1 or greater')
    .max(ORDER_PAGINATION.MAX_LIMIT, 'The limit must be 50 or lower')
    .default(ORDER_PAGINATION.DEFAULT_LIMIT),
  status: z.enum(ORDER_STATUS_VALUES).optional(),
  search: z.string().trim().max(100).optional(),
});

/** Payload for cancelling an order. */
export const cancelOrderSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .max(500, 'The cancellation reason must be at most 500 characters long')
      .optional(),
  })
  .strict();

/** Payload for updating an order status by staff. */
export const updateOrderStatusSchema = z
  .object({
    status: z.enum(ORDER_STATUS_VALUES, {
      error: 'The status is not a valid order status',
    }),
    note: z
      .string()
      .trim()
      .max(500, 'The note must be at most 500 characters long')
      .optional(),
  })
  .strict();

export function parseCustomerOrderListQuery(query) {
  return customerOrderListQuerySchema.parse(query ?? {});
}

export function parseStaffOrderListQuery(query) {
  return staffOrderListQuerySchema.parse(query ?? {});
}

export function parseCancelOrderPayload(body) {
  return cancelOrderSchema.parse(body ?? {});
}

export function parseUpdateOrderStatusPayload(body) {
  return updateOrderStatusSchema.parse(body ?? {});
}
