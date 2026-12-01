import { Request, Response } from 'express';
import {
  createUserAccount,
  deleteUserAccount,
  getCurrentUser,
  listUsers,
  loginUser,
  updateCurrentUser,
  updateStaffAccount,
  updateUserRole,
} from '../services/auth.service';
import { AppError } from '../utils/AppError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  AdminCreateUserBody,
  ListUsersQuery,
  LoginBody,
  UpdateProfileBody,
  UpdateStaffBody,
  UpdateUserRoleBody,
} from '../validators/auth.validator';

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginUser(req.body as LoginBody);
  sendSuccess(res, {
    statusCode: 200,
    message: 'Signed in successfully',
    data: result,
  });
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  sendSuccess(res, {
    statusCode: 200,
    message: 'Signed out successfully',
    data: { loggedOut: true },
  });
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const user = await getCurrentUser(req.user.id);
  sendSuccess(res, {
    statusCode: 200,
    data: user,
  });
});

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const user = await updateCurrentUser(
    req.user.id,
    req.body as UpdateProfileBody,
  );
  sendSuccess(res, {
    statusCode: 200,
    message: 'Profile updated successfully',
    data: user,
  });
});

export const getUsers = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }
  const query = req.query as unknown as ListUsersQuery;
  const result = await listUsers(query, req.user.role);
  sendSuccess(res, {
    statusCode: 200,
    data: result.items,
    meta: result.meta,
  });
});

export const createUserByAdmin = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }
    const user = await createUserAccount(
      req.body as AdminCreateUserBody,
      req.user.role,
    );
    sendSuccess(res, {
      statusCode: 201,
      message: 'User created successfully',
      data: user,
    });
  },
);

export const updateStaffByAdmin = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }
    const user = await updateStaffAccount(
      req.params.id,
      req.user.id,
      req.user.role,
      req.body as UpdateStaffBody,
    );
    sendSuccess(res, {
      statusCode: 200,
      message: 'Staff account updated successfully',
      data: user,
    });
  },
);

export const changeUserRole = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }
    const user = await updateUserRole(
      req.params.id,
      req.user.id,
      req.user.role,
      req.body as UpdateUserRoleBody,
    );
    sendSuccess(res, {
      statusCode: 200,
      message: 'User role updated successfully',
      data: user,
    });
  },
);

export const removeUserByAdmin = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }
    await deleteUserAccount(req.params.id, req.user.id, req.user.role);
    sendSuccess(res, {
      statusCode: 200,
      message: 'User deleted successfully',
      data: { deleted: true },
    });
  },
);
