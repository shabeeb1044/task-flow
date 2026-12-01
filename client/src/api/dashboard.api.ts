import { axiosClient } from './axiosClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type { DashboardSummary } from '@/types/domain.types';

export async function fetchDashboardSummaryApi(): Promise<DashboardSummary> {
  const response =
    await axiosClient.get<ApiSuccessResponse<DashboardSummary>>(
      '/dashboard/summary',
    );
  return response.data.data;
}

