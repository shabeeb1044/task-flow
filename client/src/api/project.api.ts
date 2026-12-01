import { axiosClient } from './axiosClient';
import type { ApiSuccessResponse, PaginationMeta } from '@/types/api.types';
import type {
  ProjectFilters,
  ProjectStatus,
  ProjectSummary,
  TaskDraftInput,
} from '@/types/domain.types';

export interface CreateProjectInput {
  title: string;
  description?: string;
  status?: ProjectStatus;
  dueDate?: string | null;
  memberIds?: string[];
  tasks?: TaskDraftInput[];
}

export interface UpdateProjectInput {
  title?: string;
  description?: string;
  status?: ProjectStatus;
  dueDate?: string | null;
  tasks?: TaskDraftInput[];
}

export interface AddProjectMemberInput {
  userId?: string;
  email?: string;
}

export async function fetchProjectsApi(
  filters: ProjectFilters,
): Promise<{ items: ProjectSummary[]; meta: PaginationMeta }> {
  const response = await axiosClient.get<ApiSuccessResponse<ProjectSummary[]>>(
    '/projects',
    {
      params: {
        ...(filters.search ? { search: filters.search } : {}),
        ...(filters.status && filters.status !== 'all'
          ? { status: filters.status }
          : {}),
        page: filters.page ?? 1,
        limit: filters.limit ?? 10,
      },
    },
  );

  return {
    items: response.data.data,
    meta: response.data.meta ?? {
      page: filters.page ?? 1,
      limit: filters.limit ?? 10,
      total: response.data.data.length,
      totalPages: 1,
    },
  };
}

export async function fetchProjectApi(projectId: string): Promise<ProjectSummary> {
  const response = await axiosClient.get<ApiSuccessResponse<ProjectSummary>>(
    `/projects/${projectId}`,
  );
  return response.data.data;
}

export async function createProjectApi(
  input: CreateProjectInput,
): Promise<ProjectSummary> {
  const response = await axiosClient.post<ApiSuccessResponse<ProjectSummary>>(
    '/projects',
    input,
  );
  return response.data.data;
}

export async function updateProjectApi(
  projectId: string,
  input: UpdateProjectInput,
): Promise<ProjectSummary> {
  const response = await axiosClient.patch<ApiSuccessResponse<ProjectSummary>>(
    `/projects/${projectId}`,
    input,
  );
  return response.data.data;
}

export async function deleteProjectApi(projectId: string): Promise<void> {
  await axiosClient.delete(`/projects/${projectId}`);
}

export async function addProjectMemberApi(
  projectId: string,
  input: AddProjectMemberInput,
): Promise<ProjectSummary> {
  const response = await axiosClient.post<ApiSuccessResponse<ProjectSummary>>(
    `/projects/${projectId}/members`,
    input,
  );
  return response.data.data;
}

export async function removeProjectMemberApi(
  projectId: string,
  userId: string,
): Promise<ProjectSummary> {
  const response = await axiosClient.delete<ApiSuccessResponse<ProjectSummary>>(
    `/projects/${projectId}/members/${userId}`,
  );
  return response.data.data;
}

