import { Request, Response, NextFunction } from 'express';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { verifyAccessToken } from '../utils/jwt';

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new AppError('Authentication required', 401));
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      next(new AppError('Authentication required', 401));
      return;
    }

    let claims;
    try {
      claims = verifyAccessToken(token);
    } catch {
      next(new AppError('Invalid or expired authentication token', 401));
      return;
    }

    const user = await User.findById(claims.sub).select('name email role');
    if (!user) {
      next(new AppError('User account no longer exists', 401));
      return;
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (err) {
    next(err);
  }
}

