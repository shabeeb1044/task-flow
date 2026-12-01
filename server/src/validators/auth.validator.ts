import { z } from 'zod';
import { DEFAULT_STAFF_DEPARTMENT } from '../constants/departments';
import { objectIdSchema, paginationQuerySchema } from './common.validator';

export const userRoleEnum = z.enum(['admin', 'staff']);
export const creatableUserRoleEnum = z.enum(['staff']);
export const staffDepartmentSchema = z
  .string()
  .trim()
  .min(2, 'Department must be at least 2 characters')
  .max(80, 'Department must be at most 80 characters');

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9._-]+$/,
    'Username may only contain letters, numbers, dots, underscores, or hyphens',
  )
  .min(3, 'Username must be at least 3 characters')
  .max(40, 'Username must be at most 40 characters');

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters');

const nameSchema = z
  .string()
  .trim()
  .min(2, 'Name must be at least 2 characters')
  .max(80, 'Name must be at most 80 characters');

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Please provide a valid email address');

/** Public self-registration is disabled; kept only for type compatibility. */
export const registerBodySchema = z.object({
  name: nameSchema,
  username: usernameSchema.optional(),
  email: emailSchema,
  password: passwordSchema,
  role: creatableUserRoleEnum.default('staff'),
});

export const adminCreateUserBodySchema = z.object({
  name: nameSchema,
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
  role: creatableUserRoleEnum,
  department: staffDepartmentSchema.default(DEFAULT_STAFF_DEPARTMENT),
});

export const updateStaffBodySchema = z.object({
  name: nameSchema,
  username: usernameSchema,
  email: emailSchema,
  department: staffDepartmentSchema,
  password: passwordSchema.optional(),
});

export const updateUserRoleBodySchema = z.object({
  role: creatableUserRoleEnum,
});

export const userIdParamsSchema = z.object({
  id: objectIdSchema,
});

export const loginBodySchema = z
  .object({
    identifier: z.string().trim().toLowerCase().min(2).max(120).optional(),
    email: z.string().trim().toLowerCase().min(2).max(120).optional(),
    username: z.string().trim().toLowerCase().min(2).max(120).optional(),
    password: z.string().min(1, 'Password is required').max(128),
  })
  .refine((data) => Boolean(data.identifier || data.email || data.username), {
    message: 'Email or username is required',
    path: ['identifier'],
  })
  .transform((data) => ({
    identifier: (data.identifier ?? data.email ?? data.username ?? '').trim(),
    password: data.password,
  }));

export const updateProfileBodySchema = z.object({
  name: nameSchema,
});

export const listUsersQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  role: userRoleEnum.optional(),
  /** When true, returns only accounts the actor may manage (staff). */
  managed: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .optional()
    .transform((value) => value === true || value === 'true'),
});

export type RegisterBody = z.infer<typeof registerBodySchema>;
export type AdminCreateUserBody = z.infer<typeof adminCreateUserBodySchema>;
export type UpdateStaffBody = z.infer<typeof updateStaffBodySchema>;
export type UpdateUserRoleBody = z.infer<typeof updateUserRoleBodySchema>;
export type LoginBody = z.infer<typeof loginBodySchema>;
export type UpdateProfileBody = z.infer<typeof updateProfileBodySchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
