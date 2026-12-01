import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import type {
  ApiErrorResponse,
  NormalizedApiError,
  ValidationErrorItem,
} from '@/types/api.types';
import { APP_CONFIG } from '@/utils/constants';

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly errors?: ValidationErrorItem[];

  constructor(
    message: string,
    statusCode: number,
    errors?: ValidationErrorItem[],
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    if (errors && errors.length > 0) {
      this.errors = errors;
    }
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

interface AxiosAuthHandlers {
  getToken: () => string | null;
  onUnauthorized: () => void;
}

let authHandlers: AxiosAuthHandlers = {
  getToken: () => null,
  onUnauthorized: () => undefined,
};

export function configureAxiosAuth(handlers: AxiosAuthHandlers): void {
  authHandlers = handlers;
}

function isApiErrorBody(value: unknown): value is ApiErrorResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'success' in value &&
    (value as { success: unknown }).success === false &&
    'message' in value &&
    typeof (value as { message: unknown }).message === 'string'
  );
}

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (error instanceof ApiClientError) {
    return {
      statusCode: error.statusCode,
      message: error.message,
      errors: error.errors,
    };
  }

  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<unknown>;
    const statusCode = axiosErr.response?.status ?? 0;
    const responseData = axiosErr.response?.data;

    if (isApiErrorBody(responseData)) {
      return {
        statusCode,
        message: responseData.message,
        errors: responseData.errors,
      };
    }

    if (axiosErr.code === 'ECONNABORTED') {
      return {
        statusCode: 408,
        message: 'Request timed out. Please try again.',
      };
    }

    if (!axiosErr.response) {
      return {
        statusCode: 0,
        message: 'Unable to reach the server. Check your network connection.',
      };
    }

    return {
      statusCode,
      message: axiosErr.message || 'An unexpected API error occurred.',
    };
  }

  if (error instanceof Error) {
    return {
      statusCode: 0,
      message: error.message,
    };
  }

  return {
    statusCode: 0,
    message: 'An unexpected error occurred.',
  };
}

export const axiosClient: AxiosInstance = axios.create({
  baseURL: APP_CONFIG.API_BASE_URL,
  timeout: APP_CONFIG.REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

axiosClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = authHandlers.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: unknown) => Promise.reject(error),
);

const PUBLIC_AUTH_PATHS = ['/auth/login'] as const;

function isPublicAuthRequest(url: string | undefined): boolean {
  if (!url) {
    return false;
  }
  return PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
}

axiosClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeApiError(error);
    const requestUrl = axios.isAxiosError(error) ? error.config?.url : undefined;
    const hadToken = Boolean(authHandlers.getToken());

    if (
      normalized.statusCode === 401 &&
      hadToken &&
      !isPublicAuthRequest(requestUrl)
    ) {
      authHandlers.onUnauthorized();
    }

    return Promise.reject(
      new ApiClientError(
        normalized.message,
        normalized.statusCode,
        normalized.errors,
      ),
    );
  },
);

