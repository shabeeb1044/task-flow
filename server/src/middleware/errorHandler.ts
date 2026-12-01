import { ErrorRequestHandler, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { ApiErrorResponse, ValidationErrorItem } from '../types/api.types';
import { AppError } from '../utils/AppError';
import { formatZodErrors } from './validate';

interface HttpBodyParserError extends Error {
  status?: number;
  statusCode?: number;
  type?: string;
  body?: unknown;
}

interface MongoServerDuplicateError extends Error {
  code?: number;
  keyValue?: Record<string, unknown>;
}

function isBodyParserSyntaxError(err: unknown): err is HttpBodyParserError {
  return (
    err instanceof SyntaxError &&
    'body' in err &&
    ((err as HttpBodyParserError).status === 400 ||
      (err as HttpBodyParserError).statusCode === 400)
  );
}

function isPayloadTooLargeError(err: unknown): err is HttpBodyParserError {
  if (!(err instanceof Error)) {
    return false;
  }
  const candidate = err as HttpBodyParserError;
  return (
    candidate.type === 'entity.too.large' ||
    candidate.status === 413 ||
    candidate.statusCode === 413
  );
}

function isMongoDuplicateKeyError(err: unknown): err is MongoServerDuplicateError {
  return (
    err instanceof Error &&
    'code' in err &&
    (err as MongoServerDuplicateError).code === 11000
  );
}

export const errorHandler: ErrorRequestHandler = (
  err: unknown,
  _req: Request,
  res: Response<ApiErrorResponse>,
  _next: NextFunction,
): void => {
  let statusCode = 500;
  let message = 'Internal server error';
  let errors: ValidationErrorItem[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = formatZodErrors(err);
  } else if (isBodyParserSyntaxError(err)) {
    statusCode = 400;
    message = 'Invalid JSON payload';
  } else if (isPayloadTooLargeError(err)) {
    statusCode = 413;
    message = `Request payload exceeds maximum size limit (${env.JSON_BODY_LIMIT})`;
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid format for parameter "${err.path}"`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (isMongoDuplicateKeyError(err)) {
    statusCode = 409;
    const fields = err.keyValue ? Object.keys(err.keyValue) : [];
    const fieldName = fields[0] ?? 'field';
    message = `Duplicate value provided for "${fieldName}"`;
  }

  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    if (err instanceof Error) {
      console.error('[UnhandledError]', err.name, err.message);
      if (env.NODE_ENV === 'development' && err.stack) {
        console.error(err.stack);
      }
    } else {
      console.error('[UnhandledError]', err);
    }
  }

  const responsePayload: ApiErrorResponse = {
    success: false,
    message,
    ...(errors && errors.length > 0 ? { errors } : {}),
  };

  res.status(statusCode).json(responsePayload);
};

