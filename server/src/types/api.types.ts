import { NodeEnvironment } from '../config/env';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ValidationErrorItem {
  field: string;
  message: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message?: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: ValidationErrorItem[];
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export type DatabaseConnectionStatus =
  | 'disconnected'
  | 'connected'
  | 'connecting'
  | 'disconnecting';

export interface HealthCheckData {
  status: 'ok' | 'degraded';
  environment?: NodeEnvironment;
  timestamp: string;
  uptimeSeconds: number;
  database: DatabaseConnectionStatus;
}

