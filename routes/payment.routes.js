import { Router } from 'express';
import {
  createPayment,
  getPayment,
  markSimulatedPaymentSuccessful,
  updatePaymentStatus,
} from '../controllers/payment.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validateBody } from '../middleware/validate.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  createPaymentSchema,
  updatePaymentStatusSchema,
} from '../validators/payment.validators.js';

const router = Router();

router.post(
  '/orders/:orderId/payments',
  authenticate,
  validateObjectId('orderId'),
  validateBody(createPaymentSchema),
  createPayment,
);
router.get(
  '/payments/:paymentId',
  authenticate,
  validateObjectId('paymentId'),
  getPayment,
);
router.patch(
  '/payments/:paymentId/status',
  authenticate,
  authorize('admin'),
  validateObjectId('paymentId'),
  validateBody(updatePaymentStatusSchema),
  updatePaymentStatus,
);
router.post(
  '/payments/:paymentId/simulate-success',
  authenticate,
  authorize('admin'),
  validateObjectId('paymentId'),
  markSimulatedPaymentSuccessful,
);

export default router;
