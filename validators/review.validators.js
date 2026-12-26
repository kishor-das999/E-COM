import { z } from 'zod';

const ratingSchema = z.number().int().min(1).max(5);

export const createReviewSchema = z
  .object({
    rating: ratingSchema,
    comment: z.string().trim().max(2000).default(''),
  })
  .strict();

export const updateReviewSchema = z
  .object({
    rating: ratingSchema.optional(),
    comment: z.string().trim().max(2000).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide a rating or comment to update.',
  });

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

const optionalRating = z.preprocess(
  (value) => {
    if (value === undefined) {
      return undefined;
    }

    if (typeof value !== 'string' || !/^[1-5]$/.test(value)) {
      return Number.NaN;
    }

    return Number(value);
  },
  ratingSchema.optional(),
);

export const reviewQuerySchema = z
  .object({
    page: paginationInteger(1, 1_000_000),
    limit: paginationInteger(20, 100),
    rating: optionalRating,
  })
  .strict();
