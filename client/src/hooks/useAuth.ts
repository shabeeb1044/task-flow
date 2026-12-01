import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  createUserApi,
  deleteUserApi,
  fetchCurrentUserApi,
  fetchUsersApi,
  loginApi,
  logoutApi,
  updateProfileApi,
  updateStaffApi,
  type CreateUserInput,
  type LoginInput,
  type UpdateProfileInput,
  type UpdateStaffInput,
} from '@/api/auth.api';
import { useAppDispatch, useAppSelector } from './useRedux';
import { clearAuth, setAuthUser, setCredentials } from '@/store/slices/authSlice';
import { userKeys } from './queryKeys';
import { normalizeApiError } from '@/api/axiosClient';
import type { UserRole } from '@/types/domain.types';

export function useCurrentUserQuery() {
  const token = useAppSelector((state) => state.auth.token);
  const dispatch = useAppDispatch();

  return useQuery({
    queryKey: userKeys.me(),
    queryFn: async () => {
      const user = await fetchCurrentUserApi();
      dispatch(setAuthUser(user));
      return user;
    },
    enabled: Boolean(token),
    staleTime: 60_000,
  });
}

export function useUsersQuery(
  search = '',
  page = 1,
  options?: {
    managed?: boolean;
    role?: UserRole;
    enabled?: boolean;
  },
) {
  const managed = options?.managed ?? false;
  const role = options?.role;

  return useQuery({
    queryKey: userKeys.list(search, page, managed, role),
    queryFn: () =>
      fetchUsersApi({
        search: search.trim() || undefined,
        page,
        limit: 20,
        managed,
        ...(role ? { role } : {}),
      }),
    enabled: options?.enabled ?? true,
  });
}

export function useLoginMutation() {
  const dispatch = useAppDispatch();

  return useMutation({
    mutationFn: (input: LoginInput) => loginApi(input),
    onSuccess: (data) => {
      dispatch(setCredentials(data));
      toast.success(`Welcome back, ${data.user.name}!`);
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

export function useLogoutMutation() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => logoutApi(),
    onSettled: () => {
      dispatch(clearAuth());
      queryClient.clear();
      toast.success('Signed out successfully');
    },
  });
}

export function useUpdateProfileMutation() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateProfileInput) => updateProfileApi(input),
    onSuccess: (user) => {
      dispatch(setAuthUser(user));
      void queryClient.invalidateQueries({ queryKey: userKeys.me() });
      toast.success('Profile updated');
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

export function useCreateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateUserInput) => createUserApi(input),
    onSuccess: (user) => {
      void queryClient.invalidateQueries({ queryKey: userKeys.all });
      toast.success(`Created account for ${user.name}`);
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

export function useUpdateStaffMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      input,
    }: {
      userId: string;
      input: UpdateStaffInput;
    }) => updateStaffApi(userId, input),
    onSuccess: (user) => {
      void queryClient.invalidateQueries({ queryKey: userKeys.all });
      toast.success(`Updated ${user.name}`);
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}

export function useDeleteUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => deleteUserApi(userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: userKeys.all });
      toast.success('User deleted');
    },
    onError: (error) => {
      toast.error(normalizeApiError(error).message);
    },
  });
}
