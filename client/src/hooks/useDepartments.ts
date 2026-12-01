import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  createDepartmentApi,
  fetchDepartmentsApi,
  type CreateDepartmentInput,
} from '@/api/departments.api';
import { normalizeApiError } from '@/api/axiosClient';
import { departmentKeys } from './queryKeys';

export function useDepartmentsQuery(enabled = true) {
  return useQuery({
    queryKey: departmentKeys.list(),
    queryFn: () => fetchDepartmentsApi(),
    enabled,
    staleTime: 60_000,
  });
}

export function useCreateDepartmentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateDepartmentInput) => createDepartmentApi(input),
    onSuccess: (department) => {
      void queryClient.invalidateQueries({ queryKey: departmentKeys.all });
      toast.success(`Added department "${department.name}"`);
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}
