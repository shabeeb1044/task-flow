import { UserRole } from '../models/User';

export function isPrivilegedRole(role: UserRole): boolean {
  return role === 'admin';
}

/** Staff accounts only see and update work assigned to them. */
export function seesOnlyAssignedWork(role: UserRole): boolean {
  return role === 'staff';
}

export function canManageUsers(role: UserRole): boolean {
  return isPrivilegedRole(role);
}

/** Role the actor is allowed to create. */
export function getCreatableRole(actorRole: UserRole): UserRole | null {
  if (actorRole === 'admin') {
    return 'staff';
  }
  return null;
}

/** Roles the actor may list / manage in the directory. */
export function getManageableRoles(actorRole: UserRole): UserRole[] {
  if (actorRole === 'admin') {
    return ['staff'];
  }
  return [];
}

export function canManageTargetRole(
  actorRole: UserRole,
  targetRole: UserRole,
): boolean {
  return getManageableRoles(actorRole).includes(targetRole);
}
