import { Router } from 'express';
import { getMe, login, logout, updateMe } from '../controllers/auth.controller';
import { authenticate } from '../middleware/authenticate';
import { authRateLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import {
  loginBodySchema,
  updateProfileBodySchema,
} from '../validators/auth.validator';

const authRouter = Router();

authRouter.post(
  '/login',
  authRateLimiter,
  validate({ body: loginBodySchema }),
  login,
);

authRouter.post('/logout', authenticate, logout);
authRouter.get('/me', authenticate, getMe);
authRouter.patch(
  '/me',
  authenticate,
  validate({ body: updateProfileBodySchema }),
  updateMe,
);

export default authRouter;
