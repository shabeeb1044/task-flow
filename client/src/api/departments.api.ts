import { axiosClient } from './axiosClient';
import type { ApiSuccessResponse } from '@/types/api.types';

export interface DepartmentItem {
  id: string;
  name: string;
  createdAt: string;
}

export interface CreateDepartmentInput {
  name: string;
}

export async function fetchDepartmentsApi(): Promise<DepartmentItem[]> {
  const response = await axiosClient.get<
    ApiSuccessResponse<DepartmentItem[]>
  >('/departments');
  return response.data.data;
}

export async function createDepartmentApi(
  input: CreateDepartmentInput,
): Promise<DepartmentItem> {
  const response = await axiosClient.post<
    ApiSuccessResponse<DepartmentItem>
  >('/departments', input);
  return response.data.data;
}
