import { z } from 'zod';

export const createPaymentSchema = z
  .object({
    provider: z.enum(['cash_on_delivery', 'simulated']),
  })
  .strict();

export const updatePaymentStatusSchema = z
  .object({
    status: z.enum(['succeeded', 'failed', 'cancelled']),
  })
  .strict();
