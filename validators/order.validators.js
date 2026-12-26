import { z } from 'zod';

const shippingAddressSchema = z
  .object({
    fullName: z.string().trim().min(1).max(100),
    phone: z.string().trim().min(1).max(30),
    street: z.string().trim().min(1).max(200),
    city: z.string().trim().min(1).max(100),
    state: z.string().trim().min(1).max(100),
    postalCode: z.string().trim().min(1).max(20),
    country: z.string().trim().min(1).max(100),
  })
  .strict();

export const createOrderSchema = z
  .object({
    shippingAddress: shippingAddressSchema,
  })
  .strict();

export const updateOrderStatusSchema = z
  .object({
    status: z.enum([
      'pending',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
    ]),
  })
  .strict();

const paginationInteger = (defaultValue, maximum) =>
  z.preprocess(
    (value) => {
      if (value === undefined) {
        return defaultValue;
      }

      if (typeof value !== 'string' || !/^\d+$/.test(value)) {
        return Number.NaN;
      }

      return Number(value);
    },
    z.number().int().min(1).max(maximum),
  );

export const orderQuerySchema = z
  .object({
    page: paginationInteger(1, 1_000_000),
    limit: paginationInteger(20, 100),
    status: z
      .enum([
        'pending',
        'processing',
        'shipped',
        'delivered',
        'cancelled',
      ])
      .optional(),
  })
  .strict();
