import { z } from 'zod';

const categoryFields = {
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must use letters, numbers, and hyphens.'),
  description: z.string().trim().max(1000),
};

export const createCategorySchema = z
  .object({
    ...categoryFields,
    description: categoryFields.description.default(''),
  })
  .strict();

export const updateCategorySchema = z
  .object({
    ...Object.fromEntries(
      Object.entries(categoryFields).map(([field, schema]) => [
        field,
        schema.optional(),
      ]),
    ),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one category field to update.',
  });
