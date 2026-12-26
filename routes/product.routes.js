import { Router } from 'express';
import {
  createProductHandler,
  deleteProductHandler,
  getProductHandler,
  listProductsHandler,
  updateProductHandler,
} from '../controllers/product.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  createProductSchema,
  productQuerySchema,
  updateProductSchema,
} from '../validators/product.validators.js';

const router = Router();

router.get('/', validateQuery(productQuerySchema), listProductsHandler);
router.get(
  '/:productId',
  validateObjectId('productId'),
  getProductHandler,
);
router.post(
  '/',
  authenticate,
  authorize('admin'),
  validateBody(createProductSchema),
  createProductHandler,
);
router.patch(
  '/:productId',
  authenticate,
  authorize('admin'),
  validateObjectId('productId'),
  validateBody(updateProductSchema),
  updateProductHandler,
);
router.delete(
  '/:productId',
  authenticate,
  authorize('admin'),
  validateObjectId('productId'),
  deleteProductHandler,
);

export default router;
