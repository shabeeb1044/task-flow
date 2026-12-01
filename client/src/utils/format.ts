import type { TaskPriority, TaskStatus, ProjectStatus } from '@/types/domain.types';
import type { BadgeTheme } from '@/components/common';

export function formatDate(isoString: string | null | undefined): string {
  if (!isoString) {
    return '—';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) {
    return '—';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function toDateInputValue(isoString: string | null | undefined): string {
  if (!isoString) {
    return '';
  }
  // Prefer calendar YYYY-MM-DD from the stored value so timezone conversion
  // does not shift the day shown in Edit Project / Edit Task date inputs.
  if (/^\d{4}-\d{2}-\d{2}/.test(isoString)) {
    return isoString.slice(0, 10);
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isTaskOverdue(
  deadline: string | null | undefined,
  status: TaskStatus,
): boolean {
  if (!deadline || status === 'completed') {
    return false;
  }
  const date = new Date(deadline);
  return !Number.isNaN(date.getTime()) && date.getTime() < Date.now();
}

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; theme: BadgeTheme }
> = {
  active: { label: 'Active', theme: 'blue' },
  on_hold: { label: 'On Hold', theme: 'amber' },
  completed: { label: 'Completed', theme: 'green' },
  archived: { label: 'Archived', theme: 'gray' },
};

export const TASK_STATUS_META: Record<
  TaskStatus,
  { label: string; theme: BadgeTheme }
> = {
  pending: { label: 'Pending', theme: 'gray' },
  in_progress: { label: 'In Progress', theme: 'blue' },
  completed: { label: 'Completed', theme: 'green' },
};

export const TASK_PRIORITY_META: Record<
  TaskPriority,
  { label: string; theme: BadgeTheme }
> = {
  low: { label: 'Low', theme: 'gray' },
  medium: { label: 'Medium', theme: 'blue' },
  high: { label: 'High', theme: 'amber' },
  urgent: { label: 'Urgent', theme: 'red' },
};

