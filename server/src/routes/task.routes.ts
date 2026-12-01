import { Router } from 'express';
import {
  create,
  getAll,
  getOne,
  remove,
  update,
  updateStatus,
} from '../controllers/task.controller';
import {
  addComment,
  getComments,
  getHistory,
} from '../controllers/comment.controller';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';
import { validate } from '../middleware/validate';
import {
  createTaskBodySchema,
  listTasksQuerySchema,
  taskIdParamsSchema,
  updateTaskBodySchema,
  updateTaskStatusBodySchema,
} from '../validators/task.validator';
import {
  createCommentBodySchema,
  listCommentsQuerySchema,
  taskCommentsParamsSchema,
} from '../validators/comment.validator';

const taskRouter = Router();

taskRouter.use(authenticate);

taskRouter.get('/', validate({ query: listTasksQuerySchema }), getAll);
taskRouter.post(
  '/',
  requireAdmin,
  validate({ body: createTaskBodySchema }),
  create,
);

taskRouter.get(
  '/:taskId/comments',
  validate({ params: taskCommentsParamsSchema, query: listCommentsQuerySchema }),
  getComments,
);
taskRouter.post(
  '/:taskId/comments',
  requireAdmin,
  validate({ params: taskCommentsParamsSchema, body: createCommentBodySchema }),
  addComment,
);
taskRouter.get(
  '/:taskId/history',
  validate({ params: taskCommentsParamsSchema, query: listCommentsQuerySchema }),
  getHistory,
);

taskRouter.get('/:id', validate({ params: taskIdParamsSchema }), getOne);
taskRouter.patch(
  '/:id',
  requireAdmin,
  validate({ params: taskIdParamsSchema, body: updateTaskBodySchema }),
  update,
);
taskRouter.patch(
  '/:id/status',
  validate({ params: taskIdParamsSchema, body: updateTaskStatusBodySchema }),
  updateStatus,
);
taskRouter.delete(
  '/:id',
  requireAdmin,
  validate({ params: taskIdParamsSchema }),
  remove,
);

export default taskRouter;
