import { axiosClient } from './axiosClient';
import type { ApiSuccessResponse, PaginationMeta } from '@/types/api.types';
import type { ActivityItem, CommentItem } from '@/types/domain.types';

export async function fetchTaskCommentsApi(
  taskId: string,
  page = 1,
  limit = 20,
): Promise<{ items: CommentItem[]; meta: PaginationMeta }> {
  const response = await axiosClient.get<ApiSuccessResponse<CommentItem[]>>(
    `/tasks/${taskId}/comments`,
    { params: { page, limit } },
  );
  return {
    items: response.data.data,
    meta: response.data.meta ?? {
      page,
      limit,
      total: response.data.data.length,
      totalPages: 1,
    },
  };
}

export async function createTaskCommentApi(
  taskId: string,
  content: string,
): Promise<CommentItem> {
  const response = await axiosClient.post<ApiSuccessResponse<CommentItem>>(
    `/tasks/${taskId}/comments`,
    { content },
  );
  return response.data.data;
}

export async function fetchTaskHistoryApi(
  taskId: string,
  page = 1,
  limit = 20,
): Promise<{ items: ActivityItem[]; meta: PaginationMeta }> {
  const response = await axiosClient.get<ApiSuccessResponse<ActivityItem[]>>(
    `/tasks/${taskId}/history`,
    { params: { page, limit } },
  );
  return {
    items: response.data.data,
    meta: response.data.meta ?? {
      page,
      limit,
      total: response.data.data.length,
      totalPages: 1,
    },
  };
}

