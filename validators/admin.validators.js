import { z } from 'zod';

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

const optionalActiveFilter = z.preprocess(
  (value) => {
    if (value === undefined) {
      return undefined;
    }

    if (value === 'true') {
      return true;
    }

    if (value === 'false') {
      return false;
    }

    return value;
  },
  z.boolean().optional(),
);

export const userListQuerySchema = z
  .object({
    page: paginationInteger(1, 1_000_000),
    limit: paginationInteger(20, 100),
    search: z.string().trim().min(1).max(100).optional(),
    role: z.enum(['customer', 'admin']).optional(),
    isActive: optionalActiveFilter,
  })
  .strict();

export const updateUserRoleSchema = z
  .object({
    role: z.enum(['customer', 'admin']),
  })
  .strict();
