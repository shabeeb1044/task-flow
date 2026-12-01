import { axiosClient } from './axiosClient';
import type { ApiSuccessResponse, PaginationMeta } from '@/types/api.types';
import type {
  TaskDraftInput,
  TaskFilters,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from '@/types/domain.types';

export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  deadline?: string | null;
  projectId: string;
  assignee?: string | null;
  parentId?: string | null;
  subtasks?: TaskDraftInput[];
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  deadline?: string | null;
  assignee?: string | null;
  subtasks?: TaskDraftInput[];
}

export async function fetchTasksApi(
  filters: TaskFilters,
): Promise<{ items: TaskItem[]; meta: PaginationMeta }> {
  const response = await axiosClient.get<ApiSuccessResponse<TaskItem[]>>(
    '/tasks',
    {
      params: {
        ...(filters.projectId ? { projectId: filters.projectId } : {}),
        ...(filters.search ? { search: filters.search } : {}),
        ...(filters.status && filters.status !== 'all'
          ? { status: filters.status }
          : {}),
        ...(filters.priority && filters.priority !== 'all'
          ? { priority: filters.priority }
          : {}),
        ...(filters.assignee ? { assignee: filters.assignee } : {}),
        ...(filters.assignedToMe ? { assignedToMe: true } : {}),
        ...(filters.parentId ? { parentId: filters.parentId } : {}),
        ...(filters.includeSubtasks ? { includeSubtasks: true } : {}),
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

export async function fetchProjectTasksApi(
  projectId: string,
  filters: Omit<TaskFilters, 'projectId'>,
): Promise<{ items: TaskItem[]; meta: PaginationMeta }> {
  const response = await axiosClient.get<ApiSuccessResponse<TaskItem[]>>(
    `/projects/${projectId}/tasks`,
    {
      params: {
        ...(filters.search ? { search: filters.search } : {}),
        ...(filters.status && filters.status !== 'all'
          ? { status: filters.status }
          : {}),
        ...(filters.priority && filters.priority !== 'all'
          ? { priority: filters.priority }
          : {}),
        ...(filters.assignee ? { assignee: filters.assignee } : {}),
        ...(filters.assignedToMe ? { assignedToMe: true } : {}),
        ...(filters.parentId ? { parentId: filters.parentId } : {}),
        ...(filters.includeSubtasks ? { includeSubtasks: true } : {}),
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

export async function fetchTaskApi(taskId: string): Promise<TaskItem> {
  const response = await axiosClient.get<ApiSuccessResponse<TaskItem>>(
    `/tasks/${taskId}`,
  );
  return response.data.data;
}

export async function createTaskApi(input: CreateTaskInput): Promise<TaskItem> {
  const response = await axiosClient.post<ApiSuccessResponse<TaskItem>>(
    '/tasks',
    input,
  );
  return response.data.data;
}

export async function updateTaskApi(
  taskId: string,
  input: UpdateTaskInput,
): Promise<TaskItem> {
  const response = await axiosClient.patch<ApiSuccessResponse<TaskItem>>(
    `/tasks/${taskId}`,
    input,
  );
  return response.data.data;
}

export async function updateTaskStatusApi(
  taskId: string,
  status: TaskStatus,
): Promise<TaskItem> {
  const response = await axiosClient.patch<ApiSuccessResponse<TaskItem>>(
    `/tasks/${taskId}/status`,
    { status },
  );
  return response.data.data;
}

export async function deleteTaskApi(taskId: string): Promise<void> {
  await axiosClient.delete(`/tasks/${taskId}`);
}

