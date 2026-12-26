import { Router } from 'express';
import {
  deactivateUserHandler,
  getDashboardStatsHandler,
  getOrderTotalsHandler,
  getProductTotalsHandler,
  getRevenueHandler,
  getUserHandler,
  getUserTotalsHandler,
  listUsersHandler,
  updateUserRoleHandler,
} from '../controllers/admin.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  updateUserRoleSchema,
  userListQuerySchema,
} from '../validators/admin.validators.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/access-check', (_request, response) => {
  response.status(200).json({
    message: 'Admin authorization successful.',
  });
});

router.get('/users', validateQuery(userListQuerySchema), listUsersHandler);
router.get(
  '/users/:userId',
  validateObjectId('userId'),
  getUserHandler,
);
router.patch(
  '/users/:userId/role',
  validateObjectId('userId'),
  validateBody(updateUserRoleSchema),
  updateUserRoleHandler,
);
router.delete(
  '/users/:userId',
  validateObjectId('userId'),
  deactivateUserHandler,
);

router.get('/dashboard/stats', getDashboardStatsHandler);
router.get('/dashboard/products', getProductTotalsHandler);
router.get('/dashboard/orders', getOrderTotalsHandler);
router.get('/dashboard/users', getUserTotalsHandler);
router.get('/dashboard/revenue', getRevenueHandler);

export default router;
