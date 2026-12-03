import { z } from 'zod';
import { DOSAGE_FORM_VALUES, MEDICINE_CATEGORY_VALUES, USER_ROLE_VALUES } from '@medicare/shared';
import { emailSchema, nameSchema } from './auth.js';
import { PASSWORD_POLICY, utf8ByteLength } from '@medicare/shared';

const passwordSchema = z
  .string({ error: 'The password is required' })
  .min(
    PASSWORD_POLICY.MIN_LENGTH,
    'The password must be at least ' + PASSWORD_POLICY.MIN_LENGTH + ' characters long',
  )
  .refine(
    (value) => utf8ByteLength(value) <= PASSWORD_POLICY.MAX_LENGTH,
    'The password must be at most ' + PASSWORD_POLICY.MAX_LENGTH + ' bytes long',
  )
  .refine((value) => /[A-Za-z]/.test(value), 'The password must contain at least one letter')
  .refine((value) => /[0-9]/.test(value), 'The password must contain at least one number');

const phoneSchema = z
  .string()
  .trim()
  .min(6, 'The phone number must be at least 6 characters long')
  .max(20, 'The phone number must be at most 20 characters long')
  .regex(/^\+?[0-9][0-9\s-]{5,18}$/, 'The phone number is invalid');

export const createPharmacistSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    phone: phoneSchema.optional(),
  })
  .strict();

export const updateUserStatusSchema = z
  .object({
    isActive: z.boolean({ error: 'isActive must be a boolean' }),
  })
  .strict();

export const adminUserListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  role: z.enum(USER_ROLE_VALUES).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
});

export const adminMedicineSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(160),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case')
      .max(140)
      .optional(),
    description: z.string().trim().min(5, 'Description must be at least 5 characters').max(1200),
    brand: z.string().trim().min(2, 'Brand must be at least 2 characters').max(120),
    category: z.enum(MEDICINE_CATEGORY_VALUES),
    price: z.coerce.number().min(0, 'Price must be non-negative'),
    mrp: z.coerce.number().min(0, 'MRP must be non-negative'),
    stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
    requiresPrescription: z.boolean(),
    dosageForm: z.enum(DOSAGE_FORM_VALUES),
    strength: z.string().trim().max(60).optional(),
    packSize: z.string().trim().max(60).optional(),
    imageUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (value) => value.startsWith('/images/') || z.string().url().safeParse(value).success,
        'Image URL must be an http(s) URL or a local /images/ path',
      )
      .optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => data.mrp >= data.price, {
    message: 'MRP must not be lower than selling price',
    path: ['mrp'],
  });

export const updateMedicineStockSchema = z.object({
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  price: z.coerce.number().min(0, 'Price must be non-negative').optional(),
  mrp: z.coerce.number().min(0, 'MRP must be non-negative').optional(),
}).refine(
  (data) => {
    if (data.mrp !== undefined && data.price !== undefined) {
      return data.mrp >= data.price;
    }
    return true;
  },
  {
    message: 'MRP must not be lower than selling price',
    path: ['mrp'],
  },
);

export function parseCreatePharmacistPayload(payload) {
  return createPharmacistSchema.parse(payload);
}

export function parseUpdateUserStatusPayload(payload) {
  return updateUserStatusSchema.parse(payload);
}

export function parseAdminUserListQuery(query) {
  return adminUserListQuerySchema.parse(query);
}

export function parseAdminMedicinePayload(payload) {
  return adminMedicineSchema.parse(payload);
}

export function parseUpdateMedicineStockPayload(payload) {
  return updateMedicineStockSchema.parse(payload);
}
