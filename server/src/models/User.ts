import mongoose, { Document, Model, Schema } from 'mongoose';
import { DEFAULT_STAFF_DEPARTMENT } from '../constants/departments';

export type UserRole = 'admin' | 'staff';

export const USER_ROLES: readonly UserRole[] = ['admin', 'staff'] as const;

export interface IUser {
  name: string;
  username?: string;
  email: string;
  password: string;
  role: UserRole;
  department?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserDocument extends IUser, Document {
  _id: mongoose.Types.ObjectId;
}

export interface UserDto {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: UserRole;
  department?: string;
  createdAt: string;
}

const userSchema = new Schema<IUserDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    username: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 40,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['admin', 'staff'],
      default: 'staff',
    },
    department: {
      type: String,
      trim: true,
      minlength: 2,
      maxlength: 80,
      required: false,
    },
  },
  {
    timestamps: true,
  },
);

export function toUserDto(
  user: Pick<
    IUserDocument,
    '_id' | 'name' | 'username' | 'email' | 'role' | 'department' | 'createdAt'
  >,
): UserDto {
  return {
    id: user._id.toString(),
    name: user.name,
    ...(user.username ? { username: user.username } : {}),
    email: user.email,
    role: user.role,
    ...(user.department ? { department: user.department } : {}),
    createdAt: user.createdAt.toISOString(),
  };
}

export function resolveStaffDepartment(
  department: string | undefined,
): string {
  const trimmed = department?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : DEFAULT_STAFF_DEPARTMENT;
}

export const User: Model<IUserDocument> = mongoose.model<IUserDocument>(
  'User',
  userSchema,
);
