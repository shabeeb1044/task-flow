import mongoose from 'mongoose';
import {
  Comment,
  CommentDto,
  PopulatedCommentDocument,
  toCommentDto,
} from '../models/Comment';
import {
  Activity,
  ActivityDto,
  PopulatedActivityDocument,
  toActivityDto,
} from '../models/Activity';
import { UserRole } from '../models/User';
import { assertTaskAccess } from './task.service';
import { AppError } from '../utils/AppError';
import { buildPaginationMeta, buildPaginationParams } from '../utils/pagination';
import { PaginationMeta } from '../types/api.types';
import {
  CreateCommentBody,
  ListCommentsQuery,
} from '../validators/comment.validator';

export async function createComment(
  taskId: string,
  userId: string,
  input: CreateCommentBody,
  role?: UserRole,
): Promise<CommentDto> {
  const task = await assertTaskAccess(taskId, userId, role);

  const created = await Comment.create({
    taskId: task._id,
    projectId: task.projectId,
    author: new mongoose.Types.ObjectId(userId),
    content: input.content,
  });

  await Activity.create({
    projectId: task.projectId,
    taskId: task._id,
    actor: new mongoose.Types.ObjectId(userId),
    type: 'comment_added',
    message: `Commented on "${task.title}"`,
  });

  const populated = (await Comment.findById(created._id).populate(
    'author',
    'name email role createdAt',
  )) as PopulatedCommentDocument | null;

  if (!populated) {
    throw new AppError('Comment not found after creation', 500);
  }

  return toCommentDto(populated);
}

export async function listTaskComments(
  taskId: string,
  userId: string,
  query: ListCommentsQuery,
  role?: UserRole,
): Promise<{ items: CommentDto[]; meta: PaginationMeta }> {
  const task = await assertTaskAccess(taskId, userId, role);
  const { page, limit, skip } = buildPaginationParams(query.page, query.limit);

  const filter = { taskId: task._id };

  const [docs, total] = await Promise.all([
    Comment.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'name email role createdAt')
      .exec() as unknown as Promise<PopulatedCommentDocument[]>,
    Comment.countDocuments(filter),
  ]);

  return {
    items: docs.map((doc) => toCommentDto(doc)),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function listTaskHistory(
  taskId: string,
  userId: string,
  query: ListCommentsQuery,
  role?: UserRole,
): Promise<{ items: ActivityDto[]; meta: PaginationMeta }> {
  const task = await assertTaskAccess(taskId, userId, role);
  const { page, limit, skip } = buildPaginationParams(query.page, query.limit);

  const filter = { taskId: task._id };

  const [docs, total] = await Promise.all([
    Activity.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actor', 'name email role createdAt')
      .exec() as unknown as Promise<PopulatedActivityDocument[]>,
    Activity.countDocuments(filter),
  ]);

  return {
    items: docs.map((doc) => toActivityDto(doc)),
    meta: buildPaginationMeta(page, limit, total),
  };
}
