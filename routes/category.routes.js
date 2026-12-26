import { Router } from 'express';
import {
  createCategoryHandler,
  deleteCategoryHandler,
  getCategoryHandler,
  listCategoriesHandler,
  updateCategoryHandler,
} from '../controllers/category.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validateBody } from '../middleware/validate.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  createCategorySchema,
  updateCategorySchema,
} from '../validators/category.validators.js';

const router = Router();

router.get('/', listCategoriesHandler);
router.get(
  '/:categoryId',
  validateObjectId('categoryId'),
  getCategoryHandler,
);
router.post(
  '/',
  authenticate,
  authorize('admin'),
  validateBody(createCategorySchema),
  createCategoryHandler,
);
router.patch(
  '/:categoryId',
  authenticate,
  authorize('admin'),
  validateObjectId('categoryId'),
  validateBody(updateCategorySchema),
  updateCategoryHandler,
);
router.delete(
  '/:categoryId',
  authenticate,
  authorize('admin'),
  validateObjectId('categoryId'),
  deleteCategoryHandler,
);

export default router;
