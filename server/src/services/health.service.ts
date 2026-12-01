import { env } from '../config/env';
import { getDatabaseStatus } from '../config/db';
import { HealthCheckData } from '../types/api.types';

export function getHealthStatus(): HealthCheckData {
  const database = getDatabaseStatus();
  const isHealthy = database === 'connected';

  return {
    status: isHealthy ? 'ok' : 'degraded',
    ...(env.NODE_ENV !== 'production' ? { environment: env.NODE_ENV } : {}),
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime() * 100) / 100,
    database,
  };
}
