import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from './common.validator';
import { nestedTaskBodySchema } from './task.validator';

export const projectStatusEnum = z.enum([
  'active',
  'on_hold',
  'completed',
  'archived',
]);

const optionalDateSchema = z
  .union([
    z.string().datetime({ offset: true }),
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    z.null(),
    z.literal(''),
  ])
  .optional()
  .transform((val) => {
    if (val === undefined) {
      return undefined;
    }
    if (val === null || val === '') {
      return null;
    }
    const parsed = new Date(val);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  });

export const createProjectBodySchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Project title must be at least 2 characters')
    .max(120, 'Project title must be at most 120 characters'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be at most 2000 characters')
    .default(''),
  status: projectStatusEnum.default('active'),
  dueDate: optionalDateSchema,
  memberIds: z.array(objectIdSchema).max(50).optional(),
  tasks: z.array(nestedTaskBodySchema).max(40).optional(),
});

export const updateProjectBodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Project title must be at least 2 characters')
      .max(120, 'Project title must be at most 120 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, 'Description must be at most 2000 characters')
      .optional(),
    status: projectStatusEnum.optional(),
    dueDate: optionalDateSchema,
    tasks: z.array(nestedTaskBodySchema).max(40).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const projectIdParamsSchema = z.object({
  id: objectIdSchema,
});

export const projectMemberBodySchema = z
  .object({
    userId: objectIdSchema.optional(),
    email: z.string().trim().toLowerCase().email().optional(),
  })
  .refine((data) => Boolean(data.userId || data.email), {
    message: 'Either userId or email is required to add a team member',
  });

export const removeMemberParamsSchema = z.object({
  id: objectIdSchema,
  userId: objectIdSchema,
});

export const listProjectsQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z.union([projectStatusEnum, z.literal('all')]).optional(),
});

export type CreateProjectBody = z.infer<typeof createProjectBodySchema>;
export type UpdateProjectBody = z.infer<typeof updateProjectBodySchema>;
export type ProjectMemberBody = z.infer<typeof projectMemberBodySchema>;
export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;
