import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export type NodeEnvironment = 'development' | 'production' | 'test';

export interface EnvConfig {
  readonly NODE_ENV: NodeEnvironment;
  readonly PORT: number;
  readonly MONGODB_URI: string;
  readonly CLIENT_URL: string;
  readonly CORS_ORIGINS: readonly string[];
  readonly JSON_BODY_LIMIT: string;
  readonly JWT_SECRET: string;
  readonly JWT_EXPIRES_IN: string;
  readonly BCRYPT_SALT_ROUNDS: number;
  readonly AUTH_RATE_LIMIT_WINDOW_MS: number;
  readonly AUTH_RATE_LIMIT_MAX_REQUESTS: number;
  readonly ADMIN_NAME: string;
  readonly ADMIN_USERNAME?: string;
  readonly ADMIN_EMAIL?: string;
  readonly ADMIN_PASSWORD?: string;
}

const VALID_NODE_ENVS: readonly NodeEnvironment[] = ['development', 'production', 'test'];
const BODY_LIMIT_PATTERN = /^\d+(b|kb|mb)$/i;
const JWT_EXPIRES_PATTERN = /^\d+(s|m|h|d)$/i;

function isNodeEnvironment(value: string): value is NodeEnvironment {
  return (VALID_NODE_ENVS as readonly string[]).includes(value);
}

function normalizeOrigin(rawOrigin: string): string {
  const parsed = new URL(rawOrigin);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported protocol "${parsed.protocol}"`);
  }
  return parsed.origin;
}

function parsePositiveInt(
  raw: string | undefined,
  fallback: number,
  name: string,
  min: number,
  max: number,
  errors: string[],
): number {
  if (!raw || raw.trim().length === 0) {
    return fallback;
  }
  const parsed = Number(raw.trim());
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    errors.push(`${name} must be an integer between ${min} and ${max} (received "${raw}")`);
    return fallback;
  }
  return parsed;
}

function validateEnv(): EnvConfig {
  const errors: string[] = [];

  const rawNodeEnv = process.env.NODE_ENV?.trim() ?? 'development';
  let nodeEnv: NodeEnvironment = 'development';
  if (!isNodeEnvironment(rawNodeEnv)) {
    errors.push(`NODE_ENV must be one of: ${VALID_NODE_ENVS.join(', ')} (received "${rawNodeEnv}")`);
  } else {
    nodeEnv = rawNodeEnv;
  }

  const rawPort = process.env.PORT?.trim();
  let port = 5000;
  if (!rawPort) {
    errors.push('PORT is required and cannot be empty');
  } else {
    const parsedPort = Number(rawPort);
    if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
      errors.push(`PORT must be an integer between 1 and 65535 (received "${rawPort}")`);
    } else {
      port = parsedPort;
    }
  }

  const rawMongoUri = process.env.MONGODB_URI?.trim();
  let mongoUri = '';
  if (!rawMongoUri) {
    errors.push('MONGODB_URI is required and cannot be empty');
  } else if (
    !rawMongoUri.startsWith('mongodb://') &&
    !rawMongoUri.startsWith('mongodb+srv://')
  ) {
    errors.push('MONGODB_URI must start with "mongodb://" or "mongodb+srv://"');
  } else {
    mongoUri = rawMongoUri;
  }

  const rawClientUrl = process.env.CLIENT_URL?.trim();
  const corsOrigins: string[] = [];
  if (!rawClientUrl) {
    errors.push('CLIENT_URL is required and cannot be empty');
  } else if (rawClientUrl === '*') {
    errors.push('CLIENT_URL cannot be wildcard "*" — specify explicit allowed origin(s)');
  } else {
    const entries = rawClientUrl
      .split(',')
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);

    if (entries.length === 0) {
      errors.push('CLIENT_URL must contain at least one valid origin URL');
    }

    for (const entry of entries) {
      if (entry === '*') {
        errors.push('CLIENT_URL cannot include wildcard "*"');
        continue;
      }
      try {
        corsOrigins.push(normalizeOrigin(entry));
      } catch {
        errors.push(`CLIENT_URL contains an invalid URL origin: "${entry}"`);
      }
    }
  }

  const rawBodyLimit = process.env.JSON_BODY_LIMIT?.trim() ?? '10kb';
  if (!BODY_LIMIT_PATTERN.test(rawBodyLimit)) {
    errors.push(
      `JSON_BODY_LIMIT must be a valid byte size such as "10kb" or "100kb" (received "${rawBodyLimit}")`,
    );
  }

  const rawJwtSecret = process.env.JWT_SECRET?.trim() ?? '';
  if (!rawJwtSecret) {
    errors.push('JWT_SECRET is required and cannot be empty');
  } else if (rawJwtSecret.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters long');
  }

  const rawJwtExpiresIn = process.env.JWT_EXPIRES_IN?.trim() ?? '1d';
  if (!JWT_EXPIRES_PATTERN.test(rawJwtExpiresIn)) {
    errors.push(
      `JWT_EXPIRES_IN must be a valid duration such as "15m", "1h", or "1d" (received "${rawJwtExpiresIn}")`,
    );
  }

  const bcryptSaltRounds = parsePositiveInt(
    process.env.BCRYPT_SALT_ROUNDS,
    12,
    'BCRYPT_SALT_ROUNDS',
    10,
    15,
    errors,
  );

  const authRateLimitWindowMs = parsePositiveInt(
    process.env.AUTH_RATE_LIMIT_WINDOW_MS,
    900000,
    'AUTH_RATE_LIMIT_WINDOW_MS',
    1000,
    86400000,
    errors,
  );

  const authRateLimitMaxRequests = parsePositiveInt(
    process.env.AUTH_RATE_LIMIT_MAX_REQUESTS,
    20,
    'AUTH_RATE_LIMIT_MAX_REQUESTS',
    1,
    1000,
    errors,
  );

  const adminName =
    process.env.ADMIN_NAME?.trim() ||
    process.env.SUPERADMIN_NAME?.trim() ||
    'Admin';
  const adminUsername =
    process.env.ADMIN_USERNAME?.trim().toLowerCase() ||
    process.env.SUPERADMIN_USERNAME?.trim().toLowerCase() ||
    undefined;
  const adminEmail =
    process.env.ADMIN_EMAIL?.trim().toLowerCase() ||
    process.env.SUPERADMIN_EMAIL?.trim().toLowerCase() ||
    undefined;
  const adminPassword =
    process.env.ADMIN_PASSWORD || process.env.SUPERADMIN_PASSWORD || undefined;

  if (adminPassword && adminPassword.length < 8) {
    errors.push('ADMIN_PASSWORD must be at least 8 characters when set');
  }

  if (errors.length > 0) {
    console.error('❌ Invalid environment configuration:');
    for (const err of errors) {
      console.error(`   - ${err}`);
    }
    process.exit(1);
  }

  return Object.freeze({
    NODE_ENV: nodeEnv,
    PORT: port,
    MONGODB_URI: mongoUri,
    CLIENT_URL: rawClientUrl ?? '',
    CORS_ORIGINS: Object.freeze(corsOrigins),
    JSON_BODY_LIMIT: rawBodyLimit.toLowerCase(),
    JWT_SECRET: rawJwtSecret,
    JWT_EXPIRES_IN: rawJwtExpiresIn,
    BCRYPT_SALT_ROUNDS: bcryptSaltRounds,
    AUTH_RATE_LIMIT_WINDOW_MS: authRateLimitWindowMs,
    AUTH_RATE_LIMIT_MAX_REQUESTS: authRateLimitMaxRequests,
    ADMIN_NAME: adminName,
    ...(adminUsername ? { ADMIN_USERNAME: adminUsername } : {}),
    ...(adminEmail ? { ADMIN_EMAIL: adminEmail } : {}),
    ...(adminPassword ? { ADMIN_PASSWORD: adminPassword } : {}),
  });
}

export const env: EnvConfig = validateEnv();
