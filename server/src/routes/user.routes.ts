import { Router } from 'express';
import {
  changeUserRole,
  createUserByAdmin,
  getUsers,
  removeUserByAdmin,
  updateStaffByAdmin,
} from '../controllers/auth.controller';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';
import { validate } from '../middleware/validate';
import {
  adminCreateUserBodySchema,
  listUsersQuerySchema,
  updateStaffBodySchema,
  updateUserRoleBodySchema,
  userIdParamsSchema,
} from '../validators/auth.validator';

const userRouter = Router();

userRouter.use(authenticate);

userRouter.get('/', validate({ query: listUsersQuerySchema }), getUsers);

userRouter.post(
  '/',
  requireAdmin,
  validate({ body: adminCreateUserBodySchema }),
  createUserByAdmin,
);

userRouter.patch(
  '/:id',
  requireAdmin,
  validate({ params: userIdParamsSchema, body: updateStaffBodySchema }),
  updateStaffByAdmin,
);

userRouter.patch(
  '/:id/role',
  requireAdmin,
  validate({ params: userIdParamsSchema, body: updateUserRoleBodySchema }),
  changeUserRole,
);

userRouter.delete(
  '/:id',
  requireAdmin,
  validate({ params: userIdParamsSchema }),
  removeUserByAdmin,
);

export default userRouter;
