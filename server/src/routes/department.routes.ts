import { Router } from 'express';
import {
  createDepartmentByAdmin,
  getDepartments,
} from '../controllers/department.controller';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';
import { validate } from '../middleware/validate';
import { createDepartmentBodySchema } from '../validators/department.validator';

const departmentRouter = Router();

departmentRouter.use(authenticate);

departmentRouter.get('/', getDepartments);

departmentRouter.post(
  '/',
  requireAdmin,
  validate({ body: createDepartmentBodySchema }),
  createDepartmentByAdmin,
);

export default departmentRouter;
