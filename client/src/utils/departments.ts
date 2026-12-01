export const DEFAULT_STAFF_DEPARTMENT = 'Website Developer';

export const ADD_DEPARTMENT_VALUE = '__add_department__';

export function formatDepartmentLabel(
  department: string | null | undefined,
): string {
  if (!department || department.trim().length === 0) {
    return '—';
  }
  return department;
}

export function normalizeDepartmentName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}
