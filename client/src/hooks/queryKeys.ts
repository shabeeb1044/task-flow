import type { ProjectFilters, TaskFilters } from '@/types/domain.types';

export const projectKeys = {
  all: ['projects'] as const,
  lists: () => [...projectKeys.all, 'list'] as const,
  list: (filters: ProjectFilters) => [...projectKeys.lists(), filters] as const,
  details: () => [...projectKeys.all, 'detail'] as const,
  detail: (projectId: string) => [...projectKeys.details(), projectId] as const,
};

export const taskKeys = {
  all: ['tasks'] as const,
  lists: () => [...taskKeys.all, 'list'] as const,
  list: (filters: TaskFilters) => [...taskKeys.lists(), filters] as const,
  byProject: (projectId: string, filters?: Omit<TaskFilters, 'projectId'>) =>
    [...taskKeys.all, 'project', projectId, filters ?? {}] as const,
  details: () => [...taskKeys.all, 'detail'] as const,
  detail: (taskId: string) => [...taskKeys.details(), taskId] as const,
};

export const commentKeys = {
  all: ['comments'] as const,
  byTask: (taskId: string, page = 1) =>
    [...commentKeys.all, 'task', taskId, page] as const,
};

export const activityKeys = {
  all: ['activities'] as const,
  byTask: (taskId: string, page = 1) =>
    [...activityKeys.all, 'task', taskId, page] as const,
};

export const dashboardKeys = {
  all: ['dashboard'] as const,
  summary: () => [...dashboardKeys.all, 'summary'] as const,
};

export const userKeys = {
  all: ['users'] as const,
  list: (
    search?: string,
    page = 1,
    managed = false,
    role?: string,
  ) =>
    [
      ...userKeys.all,
      'list',
      {
        search: search ?? '',
        page,
        managed,
        role: role ?? null,
      },
    ] as const,
  me: () => [...userKeys.all, 'me'] as const,
};

export const departmentKeys = {
  all: ['departments'] as const,
  list: () => [...departmentKeys.all, 'list'] as const,
};

