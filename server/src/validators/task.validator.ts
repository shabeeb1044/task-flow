import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from './common.validator';

export const taskStatusEnum = z.enum(['pending', 'in_progress', 'completed']);
export const taskPriorityEnum = z.enum(['low', 'medium', 'high', 'urgent']);

const optionalDeadlineSchema = z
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

const optionalAssigneeSchema = z
  .union([objectIdSchema, z.null(), z.literal('')])
  .optional()
  .transform((val) => {
    if (val === undefined) {
      return undefined;
    }
    return val === '' ? null : val;
  });

const taskTitleSchema = z
  .string()
  .trim()
  .min(2, 'Task title must be at least 2 characters')
  .max(160, 'Task title must be at most 160 characters');

const taskDescriptionSchema = z
  .string()
  .trim()
  .max(3000, 'Description must be at most 3000 characters')
  .default('');

export const nestedSubtaskBodySchema = z.object({
  title: taskTitleSchema,
  description: taskDescriptionSchema,
  status: taskStatusEnum.default('pending'),
  priority: taskPriorityEnum.default('medium'),
  deadline: optionalDeadlineSchema,
  assignee: optionalAssigneeSchema,
});

export const updateSubtaskItemSchema = z.object({
  id: objectIdSchema.optional(),
  title: taskTitleSchema,
  description: z
    .string()
    .trim()
    .max(3000, 'Description must be at most 3000 characters')
    .optional(),
  status: taskStatusEnum.optional(),
  priority: taskPriorityEnum.optional(),
  deadline: optionalDeadlineSchema,
  assignee: optionalAssigneeSchema,
});

export const nestedTaskBodySchema = nestedSubtaskBodySchema.extend({
  subtasks: z.array(nestedSubtaskBodySchema).max(25).optional(),
});

export const createTaskBodySchema = z
  .object({
    title: taskTitleSchema,
    description: taskDescriptionSchema,
    status: taskStatusEnum.default('pending'),
    priority: taskPriorityEnum.default('medium'),
    deadline: optionalDeadlineSchema,
    projectId: objectIdSchema,
    assignee: optionalAssigneeSchema,
    parentId: objectIdSchema.optional(),
    subtasks: z.array(nestedSubtaskBodySchema).max(25).optional(),
  })
  .refine((data) => !data.parentId || !data.subtasks || data.subtasks.length === 0, {
    message: 'Cannot create nested subtasks while creating a subtask',
    path: ['subtasks'],
  });

export const updateTaskBodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Task title must be at least 2 characters')
      .max(160, 'Task title must be at most 160 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(3000, 'Description must be at most 3000 characters')
      .optional(),
    status: taskStatusEnum.optional(),
    priority: taskPriorityEnum.optional(),
    deadline: optionalDeadlineSchema,
    assignee: optionalAssigneeSchema,
    subtasks: z.array(updateSubtaskItemSchema).max(25).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const updateTaskStatusBodySchema = z.object({
  status: taskStatusEnum,
});

export const taskIdParamsSchema = z.object({
  id: objectIdSchema,
});

export const projectTasksParamsSchema = z.object({
  projectId: objectIdSchema,
});

const booleanQuerySchema = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .optional()
  .transform((v) => v === true || v === 'true');

export const listTasksQuerySchema = paginationQuerySchema.extend({
  projectId: objectIdSchema.optional(),
  search: z.string().trim().max(100).optional(),
  status: z.union([taskStatusEnum, z.literal('all')]).optional(),
  priority: z.union([taskPriorityEnum, z.literal('all')]).optional(),
  assignee: objectIdSchema.optional(),
  parentId: z.union([objectIdSchema, z.enum(['all', 'none'])]).optional(),
  includeSubtasks: booleanQuerySchema,
  assignedToMe: booleanQuerySchema,
  overdue: booleanQuerySchema,
});

export type CreateTaskBody = z.infer<typeof createTaskBodySchema>;
export type UpdateTaskBody = z.infer<typeof updateTaskBodySchema>;
export type UpdateTaskStatusBody = z.infer<typeof updateTaskStatusBodySchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;

