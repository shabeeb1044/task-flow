import { Request, Response } from 'express';
import { ApiSuccessResponse, HealthCheckData } from '../types/api.types';
import { getHealthStatus } from '../services/health.service';
import { sendSuccess } from '../utils/apiResponse';

export function getHealth(
  _req: Request,
  res: Response<ApiSuccessResponse<HealthCheckData>>,
): void {
  const healthData = getHealthStatus();
  const statusCode = healthData.status === 'ok' ? 200 : 503;

  sendSuccess(res, {
    statusCode,
    message:
      healthData.status === 'ok'
        ? 'TaskFlow API is running'
        : 'TaskFlow API database connection degraded',
    data: healthData,
  });
}
