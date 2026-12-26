import { z } from 'zod';

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Category must be a valid ID.');

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(180)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must use letters, numbers, and hyphens.');

const productFields = {
  name: z.string().trim().min(2).max(160),
  slug: slugSchema,
  description: z.string().trim().min(10).max(10000),
  sku: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .transform((value) => value.toUpperCase())
    .optional(),
  price: z.number().finite().min(0),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/),
  stock: z.number().int().min(0),
  category: objectIdSchema,
  images: z
    .array(z.string().trim().regex(/^https?:\/\/\S+$/i))
    .max(10),
};

export const createProductSchema = z
  .object({
    ...productFields,
    currency: productFields.currency.default('BDT'),
    stock: productFields.stock.default(0),
    images: productFields.images.default([]),
  })
  .strict();

export const updateProductSchema = z
  .object({
    ...Object.fromEntries(
      Object.entries(productFields).map(([field, schema]) => [
        field,
        schema.optional(),
      ]),
    ),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one product field to update.',
  });

const optionalQueryNumber = z.preprocess(
  (value) => {
    if (value === undefined) {
      return undefined;
    }

    if (typeof value !== 'string' || value.trim() === '') {
      return Number.NaN;
    }

    return Number(value);
  },
  z.number().finite().min(0).max(1_000_000_000).optional(),
);

function queryInteger(defaultValue, maximum) {
  return z.preprocess(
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
}

export const productQuerySchema = z
  .object({
    search: z.string().trim().min(1).max(100).optional(),
    category: objectIdSchema.optional(),
    minPrice: optionalQueryNumber,
    maxPrice: optionalQueryNumber,
    page: queryInteger(1, 1_000_000),
    limit: queryInteger(20, 100),
    sort: z
      .enum(['newest', 'oldest', 'price_asc', 'price_desc', 'name_asc'])
      .default('newest'),
  })
  .strict()
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    {
      path: ['maxPrice'],
      message: 'maxPrice must be greater than or equal to minPrice.',
    },
  );
