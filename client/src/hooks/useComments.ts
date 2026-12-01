import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  createTaskCommentApi,
  fetchTaskCommentsApi,
  fetchTaskHistoryApi,
} from '@/api/comment.api';
import { normalizeApiError } from '@/api/axiosClient';
import { activityKeys, commentKeys, dashboardKeys } from './queryKeys';

export function useTaskCommentsQuery(
  taskId: string | undefined,
  page = 1,
  enabled = true,
) {
  return useQuery({
    queryKey: commentKeys.byTask(taskId ?? '', page),
    queryFn: () => fetchTaskCommentsApi(taskId ?? '', page, 15),
    enabled: Boolean(taskId) && enabled,
  });
}

export function useCreateCommentMutation(taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (content: string) => createTaskCommentApi(taskId, content),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: commentKeys.all });
      void queryClient.invalidateQueries({ queryKey: activityKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
      toast.success('Comment posted');
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

export function useTaskHistoryQuery(
  taskId: string | undefined,
  page = 1,
  enabled = true,
) {
  return useQuery({
    queryKey: activityKeys.byTask(taskId ?? '', page),
    queryFn: () => fetchTaskHistoryApi(taskId ?? '', page, 20),
    enabled: Boolean(taskId) && enabled,
  });
}

