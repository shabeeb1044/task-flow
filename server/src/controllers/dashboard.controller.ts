import { Request, Response } from 'express';
import { getDashboardSummary } from '../services/dashboard.service';
import { AppError } from '../utils/AppError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const getSummary = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const summary = await getDashboardSummary(req.user.id, req.user.role);
  sendSuccess(res, {
    statusCode: 200,
    data: summary,
  });
});
