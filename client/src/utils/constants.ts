export const STORAGE_KEYS = {
  AUTH_TOKEN: 'taskflow_auth_token',
  AUTH_USER: 'taskflow_auth_user',
  THEME: 'taskflow_theme',
  SIDEBAR_OPEN: 'taskflow_sidebar_open',
  TASK_VIEW_MODE: 'taskflow_task_view_mode',
} as const;

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) {
    return fallback;
  }
  const parsed = Number(raw.trim());
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const APP_CONFIG = {
  API_BASE_URL:
    import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:5000/api',
  APP_NAME: import.meta.env.VITE_APP_NAME?.trim() || 'TaskFlow',
  REQUEST_TIMEOUT_MS: parsePositiveInt(
    import.meta.env.VITE_REQUEST_TIMEOUT_MS,
    15000,
  ),
} as const;

