import { CorsOptions } from 'cors';
import { env } from './env';
import { AppError } from '../utils/AppError';

export const corsOptions: CorsOptions = {
  origin: (requestOrigin, callback) => {
    // Allow non-browser requests (e.g., server health probes, curl) with no Origin header
    if (!requestOrigin) {
      callback(null, true);
      return;
    }

    let normalizedRequestOrigin: string;
    try {
      normalizedRequestOrigin = new URL(requestOrigin).origin;
    } catch {
      callback(new AppError('Invalid Origin header', 403));
      return;
    }

    if (env.CORS_ORIGINS.includes(normalizedRequestOrigin)) {
      callback(null, true);
      return;
    }

    callback(new AppError('Origin not allowed by CORS policy', 403));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
};

