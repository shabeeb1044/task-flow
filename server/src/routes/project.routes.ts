import { Router } from 'express';
import {
  addMember,
  create,
  getAll,
  getOne,
  getProjectTasks,
  remove,
  removeMember,
  update,
} from '../controllers/project.controller';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';
import { validate } from '../middleware/validate';
import {
  createProjectBodySchema,
  listProjectsQuerySchema,
  projectIdParamsSchema,
  projectMemberBodySchema,
  removeMemberParamsSchema,
  updateProjectBodySchema,
} from '../validators/project.validator';
import {
  listTasksQuerySchema,
  projectTasksParamsSchema,
} from '../validators/task.validator';

const projectRouter = Router();

projectRouter.use(authenticate);

projectRouter.get('/', validate({ query: listProjectsQuerySchema }), getAll);
projectRouter.post(
  '/',
  requireAdmin,
  validate({ body: createProjectBodySchema }),
  create,
);

projectRouter.get(
  '/:projectId/tasks',
  validate({ params: projectTasksParamsSchema, query: listTasksQuerySchema }),
  getProjectTasks,
);

projectRouter.get('/:id', validate({ params: projectIdParamsSchema }), getOne);
projectRouter.patch(
  '/:id',
  requireAdmin,
  validate({ params: projectIdParamsSchema, body: updateProjectBodySchema }),
  update,
);
projectRouter.delete(
  '/:id',
  requireAdmin,
  validate({ params: projectIdParamsSchema }),
  remove,
);

projectRouter.post(
  '/:id/members',
  requireAdmin,
  validate({ params: projectIdParamsSchema, body: projectMemberBodySchema }),
  addMember,
);
projectRouter.delete(
  '/:id/members/:userId',
  requireAdmin,
  validate({ params: removeMemberParamsSchema }),
  removeMember,
);

export default projectRouter;
