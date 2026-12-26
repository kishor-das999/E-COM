import { Router } from 'express';
import {
  addCartItem,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem,
} from '../controllers/cart.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateBody } from '../middleware/validate.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  addCartItemSchema,
  updateCartItemSchema,
} from '../validators/cart.validators.js';

const router = Router();

router.use(authenticate);

router.get('/', getCart);
router.post('/items', validateBody(addCartItemSchema), addCartItem);
router.patch(
  '/items/:productId',
  validateObjectId('productId'),
  validateBody(updateCartItemSchema),
  updateCartItem,
);
router.delete(
  '/items/:productId',
  validateObjectId('productId'),
  removeCartItem,
);
router.delete('/', clearCart);

export default router;
