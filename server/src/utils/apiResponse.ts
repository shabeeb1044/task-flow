import { Response } from 'express';
import { ApiSuccessResponse, PaginationMeta } from '../types/api.types';

export interface SendSuccessOptions<T> {
  statusCode?: number;
  message?: string;
  data: T;
  meta?: PaginationMeta;
}

export function sendSuccess<T>(
  res: Response<ApiSuccessResponse<T>>,
  options: SendSuccessOptions<T>,
): Response<ApiSuccessResponse<T>> {
  const { statusCode = 200, message, data, meta } = options;

  const payload: ApiSuccessResponse<T> = {
    success: true,
    ...(message !== undefined ? { message } : {}),
    data,
    ...(meta !== undefined ? { meta } : {}),
  };

  return res.status(statusCode).json(payload);
}

