import { PaginationMeta } from '../types/api.types';

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export function buildPaginationParams(
  page = 1,
  limit = 10,
  maxLimit = 100,
): PaginationParams {
  const safePage = Number.isInteger(page) && page >= 1 ? page : 1;
  const safeLimit =
    Number.isInteger(limit) && limit >= 1 ? Math.min(limit, maxLimit) : 10;

  return {
    page: safePage,
    limit: safeLimit,
    skip: (safePage - 1) * safeLimit,
  };
}

export function buildPaginationMeta(
  page: number,
  limit: number,
  total: number,
): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 1 : Math.ceil(total / limit),
  };
}

