import { useQuery } from '@tanstack/react-query';
import { fetchDashboardSummaryApi } from '@/api/dashboard.api';
import { dashboardKeys } from './queryKeys';

export function useDashboardSummaryQuery() {
  return useQuery({
    queryKey: dashboardKeys.summary(),
    queryFn: fetchDashboardSummaryApi,
  });
}

