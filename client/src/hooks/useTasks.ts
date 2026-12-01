import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  createTaskApi,
  deleteTaskApi,
  fetchProjectTasksApi,
  fetchTaskApi,
  fetchTasksApi,
  updateTaskApi,
  updateTaskStatusApi,
  type CreateTaskInput,
  type UpdateTaskInput,
} from '@/api/task.api';
import { normalizeApiError } from '@/api/axiosClient';
import type { TaskFilters, TaskItem, TaskStatus } from '@/types/domain.types';
import { activityKeys, dashboardKeys, taskKeys } from './queryKeys';

export function useTasksQuery(filters: TaskFilters) {
  return useQuery({
    queryKey: taskKeys.list(filters),
    queryFn: () => fetchTasksApi(filters),
  });
}

export function useProjectTasksQuery(
  projectId: string | undefined,
  filters: Omit<TaskFilters, 'projectId'>,
) {
  return useQuery({
    queryKey: taskKeys.byProject(projectId ?? '', filters),
    queryFn: () => fetchProjectTasksApi(projectId ?? '', filters),
    enabled: Boolean(projectId),
  });
}

export function useTaskQuery(taskId: string | undefined) {
  return useQuery({
    queryKey: taskKeys.detail(taskId ?? ''),
    queryFn: () => fetchTaskApi(taskId ?? ''),
    enabled: Boolean(taskId),
  });
}

function invalidateTaskQueries(
  queryClient: ReturnType<typeof useQueryClient>,
): void {
  void queryClient.invalidateQueries({ queryKey: taskKeys.all });
  void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
}

export function useCreateTaskMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateTaskInput) => createTaskApi(input),
    onSuccess: (_task, input) => {
      invalidateTaskQueries(queryClient);
      toast.success(input.parentId ? 'Subtask created' : 'Task created');
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

export function useCreateManyTasksMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (inputs: readonly CreateTaskInput[]) => {
      const created: TaskItem[] = [];
      for (const input of inputs) {
        created.push(await createTaskApi(input));
      }
      return created;
    },
    onSuccess: (created) => {
      invalidateTaskQueries(queryClient);
      const count = created.length;
      toast.success(
        count === 1
          ? 'Subtask created'
          : `${count} subtasks created`,
      );
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

export function useUpdateTaskMutation(taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateTaskInput) => updateTaskApi(taskId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: taskKeys.all });
      void queryClient.invalidateQueries({ queryKey: taskKeys.detail(taskId) });
      void queryClient.invalidateQueries({ queryKey: activityKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
      toast.success('Task updated');
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

export function useUpdateTaskStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) =>
      updateTaskStatusApi(taskId, status),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: taskKeys.all });
      void queryClient.invalidateQueries({
        queryKey: taskKeys.detail(updated.id),
      });
      void queryClient.invalidateQueries({ queryKey: activityKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
      toast.success('Task status updated');
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

export function useDeleteTaskMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (taskId: string) => deleteTaskApi(taskId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: taskKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
      toast.success('Task deleted');
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

