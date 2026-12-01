import { ValidationErrorItem } from '../types/api.types';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly errors?: ValidationErrorItem[];

  constructor(
    message: string,
    statusCode = 500,
    errors?: ValidationErrorItem[],
    isOperational = true,
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    if (errors && errors.length > 0) {
      this.errors = errors;
    }

    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

