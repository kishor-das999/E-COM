import { Router } from 'express';
import {
  createReview,
  deleteReview,
  listReviews,
  updateReview,
} from '../controllers/review.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import {
  createReviewSchema,
  reviewQuerySchema,
  updateReviewSchema,
} from '../validators/review.validators.js';

const router = Router();

router.get(
  '/products/:productId/reviews',
  validateObjectId('productId'),
  validateQuery(reviewQuerySchema),
  listReviews,
);
router.post(
  '/products/:productId/reviews',
  authenticate,
  validateObjectId('productId'),
  validateBody(createReviewSchema),
  createReview,
);
router.patch(
  '/reviews/:reviewId',
  authenticate,
  validateObjectId('reviewId'),
  validateBody(updateReviewSchema),
  updateReview,
);
router.delete(
  '/reviews/:reviewId',
  authenticate,
  validateObjectId('reviewId'),
  deleteReview,
);

export default router;
