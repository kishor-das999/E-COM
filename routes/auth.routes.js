import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  getProfile,
  login,
  register,
} from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateBody } from '../middleware/validate.js';
import {
  loginSchema,
  registrationSchema,
} from '../validators/auth.validators.js';

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Try again later.' },
});
const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many registration attempts. Try again later.' },
});

router.post(
  '/register',
  registrationLimiter,
  validateBody(registrationSchema),
  register,
);
router.post('/login', loginLimiter, validateBody(loginSchema), login);
router.get('/me', authenticate, getProfile);

export default router;
