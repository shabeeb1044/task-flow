import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  addProjectMemberApi,
  createProjectApi,
  deleteProjectApi,
  fetchProjectApi,
  fetchProjectsApi,
  removeProjectMemberApi,
  updateProjectApi,
  type AddProjectMemberInput,
  type CreateProjectInput,
  type UpdateProjectInput,
} from '@/api/project.api';
import { normalizeApiError } from '@/api/axiosClient';
import type { ProjectFilters, TaskDraftInput } from '@/types/domain.types';
import { dashboardKeys, projectKeys, taskKeys } from './queryKeys';

function countDraftTasks(drafts: readonly TaskDraftInput[] | undefined): number {
  if (!drafts || drafts.length === 0) {
    return 0;
  }
  return drafts.reduce(
    (sum, draft) => sum + 1 + countDraftTasks(draft.subtasks),
    0,
  );
}

export function useProjectsQuery(filters: ProjectFilters) {
  return useQuery({
    queryKey: projectKeys.list(filters),
    queryFn: () => fetchProjectsApi(filters),
  });
}

export function useProjectQuery(projectId: string | undefined) {
  return useQuery({
    queryKey: projectKeys.detail(projectId ?? ''),
    queryFn: () => fetchProjectApi(projectId ?? ''),
    enabled: Boolean(projectId),
  });
}

export function useCreateProjectMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateProjectInput) => createProjectApi(input),
    onSuccess: (_project, input) => {
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
      void queryClient.invalidateQueries({ queryKey: taskKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
      const createdCount = countDraftTasks(input.tasks);
      toast.success(
        createdCount > 0
          ? `Project created with ${createdCount} ${createdCount === 1 ? 'task' : 'tasks'}`
          : 'Project created',
      );
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

export function useUpdateProjectMutation(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateProjectInput) =>
      updateProjectApi(projectId, input),
    onSuccess: (_project, input) => {
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
      void queryClient.invalidateQueries({
        queryKey: projectKeys.detail(projectId),
      });
      void queryClient.invalidateQueries({ queryKey: taskKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
      const addedCount = countDraftTasks(input.tasks);
      toast.success(
        addedCount > 0
          ? `Project updated with ${addedCount} new ${addedCount === 1 ? 'task' : 'tasks'}`
          : 'Project updated',
      );
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

export function useDeleteProjectMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (projectId: string) => deleteProjectApi(projectId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectKeys.all });
      void queryClient.invalidateQueries({ queryKey: taskKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
      toast.success('Project deleted');
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

export function useAddProjectMemberMutation(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: AddProjectMemberInput) =>
      addProjectMemberApi(projectId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: projectKeys.detail(projectId),
      });
      void queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
      toast.success('Team member added');
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

export function useRemoveProjectMemberMutation(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => removeProjectMemberApi(projectId, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: projectKeys.detail(projectId),
      });
      void queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: taskKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
      toast.success('Team member removed');
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

