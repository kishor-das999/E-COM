import { Router } from 'express';
import {
  cancelOrder,
  changeOrderStatus,
  createOrder,
  getOrder,
  listAllOrders,
  listMyOrders,
} from '../controllers/order.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  createOrderSchema,
  orderQuerySchema,
  updateOrderStatusSchema,
} from '../validators/order.validators.js';

const router = Router();

router.post(
  '/',
  authenticate,
  validateBody(createOrderSchema),
  createOrder,
);
router.get(
  '/my',
  authenticate,
  validateQuery(orderQuerySchema),
  listMyOrders,
);
router.get(
  '/',
  authenticate,
  authorize('admin'),
  validateQuery(orderQuerySchema),
  listAllOrders,
);
router.get(
  '/:orderId',
  authenticate,
  validateObjectId('orderId'),
  getOrder,
);
router.patch(
  '/:orderId/status',
  authenticate,
  authorize('admin'),
  validateObjectId('orderId'),
  validateBody(updateOrderStatusSchema),
  changeOrderStatus,
);
router.post(
  '/:orderId/cancel',
  authenticate,
  validateObjectId('orderId'),
  cancelOrder,
);

export default router;
