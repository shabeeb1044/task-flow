import { axiosClient } from './axiosClient';
import type { ApiSuccessResponse, PaginationMeta } from '@/types/api.types';
import type { AuthUser, UserRole } from '@/types/domain.types';

export interface LoginInput {
  identifier: string;
  password: string;
}

export interface AuthPayload {
  token: string;
  user: AuthUser;
}

export interface UpdateProfileInput {
  name: string;
}

export interface CreateUserInput {
  name: string;
  username: string;
  email: string;
  password: string;
  role: Extract<UserRole, 'staff'>;
  department: string;
}

export interface UpdateStaffInput {
  name: string;
  username: string;
  email: string;
  department: string;
  password?: string;
}

export async function loginApi(input: LoginInput): Promise<AuthPayload> {
  const response = await axiosClient.post<ApiSuccessResponse<AuthPayload>>(
    '/auth/login',
    input,
  );
  return response.data.data;
}

export async function logoutApi(): Promise<void> {
  await axiosClient.post('/auth/logout');
}

export async function fetchCurrentUserApi(): Promise<AuthUser> {
  const response =
    await axiosClient.get<ApiSuccessResponse<AuthUser>>('/auth/me');
  return response.data.data;
}

export async function updateProfileApi(
  input: UpdateProfileInput,
): Promise<AuthUser> {
  const response = await axiosClient.patch<ApiSuccessResponse<AuthUser>>(
    '/auth/me',
    input,
  );
  return response.data.data;
}

export async function fetchUsersApi(params: {
  search?: string;
  page?: number;
  limit?: number;
  managed?: boolean;
  role?: UserRole;
}): Promise<{ items: AuthUser[]; meta: PaginationMeta }> {
  const response = await axiosClient.get<ApiSuccessResponse<AuthUser[]>>(
    '/users',
    {
      params: {
        ...(params.search ? { search: params.search } : {}),
        ...(params.managed ? { managed: true } : {}),
        ...(params.role ? { role: params.role } : {}),
        page: params.page ?? 1,
        limit: params.limit ?? 20,
      },
    },
  );
  return {
    items: response.data.data,
    meta: response.data.meta ?? {
      page: 1,
      limit: 20,
      total: response.data.data.length,
      totalPages: 1,
    },
  };
}

export async function createUserApi(input: CreateUserInput): Promise<AuthUser> {
  const response = await axiosClient.post<ApiSuccessResponse<AuthUser>>(
    '/users',
    input,
  );
  return response.data.data;
}

export async function updateStaffApi(
  userId: string,
  input: UpdateStaffInput,
): Promise<AuthUser> {
  const response = await axiosClient.patch<ApiSuccessResponse<AuthUser>>(
    `/users/${userId}`,
    input,
  );
  return response.data.data;
}

export async function deleteUserApi(userId: string): Promise<void> {
  await axiosClient.delete(`/users/${userId}`);
}
