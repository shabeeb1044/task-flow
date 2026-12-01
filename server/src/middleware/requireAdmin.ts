import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import { isPrivilegedRole } from '../utils/roles';

/** Allows Admin accounts only (not staff). */
export function requireAdmin(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (!req.user) {
    next(new AppError('Authentication required', 401));
    return;
  }
  if (!isPrivilegedRole(req.user.role)) {
    next(new AppError('Admin privileges are required for this action', 403));
    return;
  }
  next();
}
