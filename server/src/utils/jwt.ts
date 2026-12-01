import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import type { UserRole } from '../models/User';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

function isUserRole(value: unknown): value is UserRole {
  return value === 'admin' || value === 'staff';
}

export function signAccessToken(payload: AccessTokenPayload): string {
  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ['HS256'],
  });

  if (typeof decoded === 'string') {
    throw new Error('Invalid token payload');
  }

  const payload = decoded as JwtPayload;
  if (
    typeof payload.sub !== 'string' ||
    typeof payload.email !== 'string' ||
    !isUserRole(payload.role)
  ) {
    throw new Error('Malformed token claims');
  }

  return {
    sub: payload.sub,
    email: payload.email,
    role: payload.role,
  };
}
