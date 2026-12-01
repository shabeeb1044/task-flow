import { Request, Response } from 'express';
import {
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
  updateTaskStatus,
} from '../services/task.service';
import { AppError } from '../utils/AppError';
import { seesOnlyAssignedWork } from '../utils/roles';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  CreateTaskBody,
  ListTasksQuery,
  UpdateTaskBody,
  UpdateTaskStatusBody,
} from '../validators/task.validator';

export const create = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const task = await createTask(req.user.id, req.body as CreateTaskBody);
  sendSuccess(res, {
    statusCode: 201,
    message: 'Task created successfully',
    data: task,
  });
});

export const getAll = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const query = req.query as unknown as ListTasksQuery;
  const scopedQuery: ListTasksQuery = seesOnlyAssignedWork(req.user.role)
    ? { ...query, assignedToMe: true }
    : query;
  const result = await listTasks(req.user.id, scopedQuery);
  sendSuccess(res, {
    statusCode: 200,
    data: result.items,
    meta: result.meta,
  });
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const task = await getTaskById(req.params.id, req.user.id, req.user.role);
  sendSuccess(res, {
    statusCode: 200,
    data: task,
  });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const task = await updateTask(
    req.params.id,
    req.user.id,
    req.body as UpdateTaskBody,
    req.user.role,
  );
  sendSuccess(res, {
    statusCode: 200,
    message: 'Task updated successfully',
    data: task,
  });
});

export const updateStatus = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }
    const { status } = req.body as UpdateTaskStatusBody;
    const task = await updateTaskStatus(
      req.params.id,
      req.user.id,
      status,
      req.user.role,
    );
    sendSuccess(res, {
      statusCode: 200,
      message: 'Task status updated successfully',
      data: task,
    });
  },
);

export const remove = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  await deleteTask(req.params.id, req.user.id);
  sendSuccess(res, {
    statusCode: 200,
    message: 'Task deleted successfully',
    data: { deleted: true },
  });
});
