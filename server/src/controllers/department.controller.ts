import { Request, Response } from 'express';
import {
  createDepartment,
  listDepartments,
} from '../services/department.service';
import { AppError } from '../utils/AppError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { CreateDepartmentBody } from '../validators/department.validator';

export const getDepartments = asyncHandler(
  async (_req: Request, res: Response) => {
    const departments = await listDepartments();
    sendSuccess(res, {
      statusCode: 200,
      data: departments,
    });
  },
);

export const createDepartmentByAdmin = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const body = req.body as CreateDepartmentBody;
    const department = await createDepartment(body.name);

    sendSuccess(res, {
      statusCode: 201,
      message: 'Department created successfully',
      data: department,
    });
  },
);
