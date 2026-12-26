import { z } from 'zod';

const productIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Product ID must be a valid MongoDB ID.');

const quantitySchema = z
  .number()
  .int()
  .min(1, 'Quantity must be at least 1.')
  .refine(Number.isSafeInteger, 'Quantity must be a safe whole number.');

export const addCartItemSchema = z
  .object({
    productId: productIdSchema,
    quantity: quantitySchema,
  })
  .strict();

export const updateCartItemSchema = z
  .object({
    quantity: quantitySchema,
  })
  .strict();
