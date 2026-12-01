import type { BadgeTheme } from '@/components/common';
import type { UserRole } from '@/types/domain.types';

export function canManageUsers(role: UserRole | undefined | null): boolean {
  return role === 'admin';
}

export function canManageTasks(role: UserRole | undefined | null): boolean {
  return role === 'admin';
}

/** Staff accounts only see and update work assigned to them. */
export function seesOnlyAssignedWork(
  role: UserRole | undefined | null,
): boolean {
  return role === 'staff';
}

/** Role the signed-in actor is allowed to create. */
export function getCreatableRole(
  actorRole: UserRole | undefined | null,
): Extract<UserRole, 'staff'> | null {
  if (actorRole === 'admin') {
    return 'staff';
  }
  return null;
}

export function formatRoleLabel(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'Admin';
    case 'staff':
      return 'Staff';
    default:
      return role;
  }
}

export function roleBadgeTheme(role: UserRole): BadgeTheme {
  switch (role) {
    case 'admin':
      return 'blue';
    case 'staff':
      return 'gray';
    default:
      return 'gray';
  }
}
