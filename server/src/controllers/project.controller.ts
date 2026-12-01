import { Request, Response } from 'express';
import {
  addProjectMember,
  createProject,
  deleteProject,
  getProjectById,
  listProjects,
  removeProjectMember,
  updateProject,
} from '../services/project.service';
import { listTasks } from '../services/task.service';
import { AppError } from '../utils/AppError';
import { seesOnlyAssignedWork } from '../utils/roles';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  CreateProjectBody,
  ListProjectsQuery,
  ProjectMemberBody,
  UpdateProjectBody,
} from '../validators/project.validator';
import { ListTasksQuery } from '../validators/task.validator';

export const create = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const project = await createProject(
    req.user.id,
    req.body as CreateProjectBody,
  );
  sendSuccess(res, {
    statusCode: 201,
    message: 'Project created successfully',
    data: project,
  });
});

export const getAll = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const query = req.query as unknown as ListProjectsQuery;
  const result = await listProjects(req.user.id, query, req.user.role);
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
  const project = await getProjectById(req.params.id, req.user.id, req.user.role);
  sendSuccess(res, {
    statusCode: 200,
    data: project,
  });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const project = await updateProject(
    req.params.id,
    req.user.id,
    req.body as UpdateProjectBody,
  );
  sendSuccess(res, {
    statusCode: 200,
    message: 'Project updated successfully',
    data: project,
  });
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  await deleteProject(req.params.id, req.user.id);
  sendSuccess(res, {
    statusCode: 200,
    message: 'Project deleted successfully',
    data: { deleted: true },
  });
});

export const addMember = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const project = await addProjectMember(
    req.params.id,
    req.user.id,
    req.body as ProjectMemberBody,
  );
  sendSuccess(res, {
    statusCode: 200,
    message: 'Team member added successfully',
    data: project,
  });
});

export const removeMember = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }
    const project = await removeProjectMember(
      req.params.id,
      req.user.id,
      req.params.userId,
    );
    sendSuccess(res, {
      statusCode: 200,
      message: 'Team member removed successfully',
      data: project,
    });
  },
);

export const getProjectTasks = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }
    const query = req.query as unknown as ListTasksQuery;
    const result = await listTasks(req.user.id, {
      ...query,
      projectId: req.params.projectId,
      ...(seesOnlyAssignedWork(req.user.role) ? { assignedToMe: true } : {}),
    });
    sendSuccess(res, {
      statusCode: 200,
      data: result.items,
      meta: result.meta,
    });
  },
);
