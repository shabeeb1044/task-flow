import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from './common.validator';

export const taskCommentsParamsSchema = z.object({
  taskId: objectIdSchema,
});

export const createCommentBodySchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(2000, 'Comment must be at most 2000 characters'),
});

export const listCommentsQuerySchema = paginationQuerySchema;

export type CreateCommentBody = z.infer<typeof createCommentBodySchema>;
export type ListCommentsQuery = z.infer<typeof listCommentsQuerySchema>;

