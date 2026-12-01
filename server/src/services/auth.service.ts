import { FilterQuery } from 'mongoose';
import {
  IUserDocument,
  resolveStaffDepartment,
  toUserDto,
  User,
  UserDto,
  UserRole,
} from '../models/User';
import { AppError } from '../utils/AppError';
import { signAccessToken } from '../utils/jwt';
import {
  compareDummyPassword,
  comparePassword,
  hashPassword,
} from '../utils/password';
import { buildPaginationMeta, buildPaginationParams } from '../utils/pagination';
import { escapeRegex } from '../utils/regex';
import { PaginationMeta } from '../types/api.types';
import {
  AdminCreateUserBody,
  ListUsersQuery,
  LoginBody,
  UpdateProfileBody,
  UpdateStaffBody,
  UpdateUserRoleBody,
} from '../validators/auth.validator';
import { Task } from '../models/Task';
import { Project } from '../models/Project';
import { assertDepartmentExists } from './department.service';
import {
  canManageTargetRole,
  canManageUsers,
  getCreatableRole,
  getManageableRoles,
} from '../utils/roles';

export interface AuthResponseDto {
  token: string;
  user: UserDto;
}

export async function createUserAccount(
  input: AdminCreateUserBody,
  actorRole: UserRole,
): Promise<UserDto> {
  if (!canManageUsers(actorRole)) {
    throw new AppError('You are not allowed to create user accounts', 403);
  }

  const allowedRole = getCreatableRole(actorRole);
  if (!allowedRole || input.role !== allowedRole) {
    throw new AppError('Admins can only create Staff accounts', 403);
  }

  const existingEmail = await User.findOne({ email: input.email }).lean();
  if (existingEmail) {
    throw new AppError('An account with this email already exists', 409);
  }

  const existingUsername = await User.findOne({
    username: input.username,
  }).lean();
  if (existingUsername) {
    throw new AppError('This username is already taken', 409);
  }

  const department = await assertDepartmentExists(
    resolveStaffDepartment(input.department),
  );

  const passwordHash = await hashPassword(input.password);
  const created = await User.create({
    name: input.name,
    username: input.username,
    email: input.email,
    password: passwordHash,
    role: input.role,
    department,
  });

  return toUserDto(created);
}

export async function updateStaffAccount(
  targetUserId: string,
  requesterId: string,
  requesterRole: UserRole,
  input: UpdateStaffBody,
): Promise<UserDto> {
  if (!canManageUsers(requesterRole)) {
    throw new AppError('You are not allowed to update staff accounts', 403);
  }

  if (targetUserId === requesterId) {
    throw new AppError('Use profile settings to update your own account', 400);
  }

  const target = await User.findById(targetUserId);
  if (!target) {
    throw new AppError('User not found', 404);
  }

  if (!canManageTargetRole(requesterRole, target.role)) {
    throw new AppError('You cannot manage this user account', 403);
  }

  if (input.email !== target.email) {
    const existingEmail = await User.findOne({
      email: input.email,
      _id: { $ne: target._id },
    }).lean();
    if (existingEmail) {
      throw new AppError('An account with this email already exists', 409);
    }
  }

  if (input.username !== target.username) {
    const existingUsername = await User.findOne({
      username: input.username,
      _id: { $ne: target._id },
    }).lean();
    if (existingUsername) {
      throw new AppError('This username is already taken', 409);
    }
  }

  const department = await assertDepartmentExists(
    resolveStaffDepartment(input.department),
  );

  target.name = input.name;
  target.username = input.username;
  target.email = input.email;
  target.department = department;

  if (input.password) {
    target.password = await hashPassword(input.password);
  }

  await target.save();

  return toUserDto(target);
}

export async function updateUserRole(
  targetUserId: string,
  requesterId: string,
  requesterRole: UserRole,
  input: UpdateUserRoleBody,
): Promise<UserDto> {
  if (!canManageUsers(requesterRole)) {
    throw new AppError('You are not allowed to change user roles', 403);
  }

  if (targetUserId === requesterId) {
    throw new AppError('You cannot change your own role', 400);
  }

  const target = await User.findById(targetUserId);
  if (!target) {
    throw new AppError('User not found', 404);
  }

  if (!canManageTargetRole(requesterRole, target.role)) {
    throw new AppError('You cannot manage this user account', 403);
  }

  const allowedRole = getCreatableRole(requesterRole);
  if (!allowedRole || input.role !== allowedRole) {
    throw new AppError('You cannot assign that role', 403);
  }

  target.role = input.role;
  await target.save();

  return toUserDto(target);
}

export async function deleteUserAccount(
  targetUserId: string,
  requesterId: string,
  requesterRole: UserRole,
): Promise<void> {
  if (!canManageUsers(requesterRole)) {
    throw new AppError('You are not allowed to delete user accounts', 403);
  }

  if (targetUserId === requesterId) {
    throw new AppError('You cannot delete your own account', 400);
  }

  const userDoc = await User.findById(targetUserId);
  if (!userDoc) {
    throw new AppError('User not found', 404);
  }

  if (!canManageTargetRole(requesterRole, userDoc.role)) {
    throw new AppError('You cannot delete this user account', 403);
  }

  await Promise.all([
    Task.updateMany({ assignee: userDoc._id }, { $set: { assignee: null } }),
    Project.updateMany(
      { members: userDoc._id },
      { $pull: { members: userDoc._id } },
    ),
  ]);

  await userDoc.deleteOne();
}

export async function loginUser(input: LoginBody): Promise<AuthResponseDto> {
  const userDoc = await User.findOne({
    $or: [{ email: input.identifier }, { username: input.identifier }],
  }).select('+password');

  if (!userDoc) {
    // Run dummy bcrypt compare to avoid timing oracle between unknown account & wrong password
    await compareDummyPassword(input.password);
    throw new AppError('Invalid email/username or password', 401);
  }

  const isPasswordValid = await comparePassword(
    input.password,
    userDoc.password,
  );
  if (!isPasswordValid) {
    throw new AppError('Invalid email/username or password', 401);
  }

  const user = toUserDto(userDoc);
  const token = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  return { token, user };
}

export async function getCurrentUser(userId: string): Promise<UserDto> {
  const userDoc = await User.findById(userId);
  if (!userDoc) {
    throw new AppError('User not found', 404);
  }
  return toUserDto(userDoc);
}

export async function updateCurrentUser(
  userId: string,
  input: UpdateProfileBody,
): Promise<UserDto> {
  const updated = await User.findByIdAndUpdate(
    userId,
    { $set: { name: input.name } },
    { new: true, runValidators: true },
  );
  if (!updated) {
    throw new AppError('User not found', 404);
  }
  return toUserDto(updated);
}

export async function listUsers(
  query: ListUsersQuery,
  actorRole: UserRole,
): Promise<{ items: UserDto[]; meta: PaginationMeta }> {
  const { page, limit, skip } = buildPaginationParams(query.page, query.limit);
  const filter: FilterQuery<IUserDocument> = {};

  if (query.managed) {
    if (!canManageUsers(actorRole)) {
      throw new AppError('You are not allowed to list managed users', 403);
    }

    const manageableRoles = getManageableRoles(actorRole);
    filter.role = { $in: manageableRoles };

    if (query.role) {
      if (!manageableRoles.includes(query.role)) {
        throw new AppError('You cannot filter by that role', 403);
      }
      filter.role = query.role;
    }
  } else if (query.role) {
    filter.role = query.role;
  }

  if (query.search && query.search.length > 0) {
    const safePattern = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { name: safePattern },
      { email: safePattern },
      { username: safePattern },
    ];
  }

  const [docs, total] = await Promise.all([
    User.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return {
    items: docs.map((doc) => toUserDto(doc)),
    meta: buildPaginationMeta(page, limit, total),
  };
}
