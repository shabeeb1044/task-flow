import { Request, Response } from 'express';
import {
  createComment,
  listTaskComments,
  listTaskHistory,
} from '../services/comment.service';
import { AppError } from '../utils/AppError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  CreateCommentBody,
  ListCommentsQuery,
} from '../validators/comment.validator';

export const addComment = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const comment = await createComment(
    req.params.taskId,
    req.user.id,
    req.body as CreateCommentBody,
    req.user.role,
  );
  sendSuccess(res, {
    statusCode: 201,
    message: 'Comment added successfully',
    data: comment,
  });
});

export const getComments = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const query = req.query as unknown as ListCommentsQuery;
  const result = await listTaskComments(
    req.params.taskId,
    req.user.id,
    query,
    req.user.role,
  );
  sendSuccess(res, {
    statusCode: 200,
    data: result.items,
    meta: result.meta,
  });
});

export const getHistory = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const query = req.query as unknown as ListCommentsQuery;
  const result = await listTaskHistory(
    req.params.taskId,
    req.user.id,
    query,
    req.user.role,
  );
  sendSuccess(res, {
    statusCode: 200,
    data: result.items,
    meta: result.meta,
  });
});
