import { DEFAULT_STAFF_DEPARTMENTS } from '../constants/departments';
import {
  Department,
  DepartmentDto,
  toDepartmentDto,
} from '../models/Department';
import { AppError } from '../utils/AppError';
import { escapeRegex } from '../utils/regex';

export async function seedDefaultDepartments(): Promise<void> {
  for (const name of DEFAULT_STAFF_DEPARTMENTS) {
    const existing = await Department.findOne({
      name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' },
    }).lean();

    if (!existing) {
      await Department.create({ name });
    }
  }
}

export async function listDepartments(): Promise<DepartmentDto[]> {
  const docs = await Department.find({}).sort({ name: 1 });
  return docs.map((doc) => toDepartmentDto(doc));
}

export async function createDepartment(name: string): Promise<DepartmentDto> {
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    throw new AppError('Department name must be at least 2 characters', 400);
  }
  if (trimmed.length > 80) {
    throw new AppError('Department name must be at most 80 characters', 400);
  }

  const existing = await Department.findOne({
    name: { $regex: `^${escapeRegex(trimmed)}$`, $options: 'i' },
  }).lean();

  if (existing) {
    throw new AppError('This department already exists', 409);
  }

  const created = await Department.create({ name: trimmed });
  return toDepartmentDto(created);
}

export async function assertDepartmentExists(name: string): Promise<string> {
  const trimmed = name.trim();
  const found = await Department.findOne({
    name: { $regex: `^${escapeRegex(trimmed)}$`, $options: 'i' },
  });

  if (!found) {
    throw new AppError(
      'Select an existing department or add a new one first',
      400,
    );
  }

  return found.name;
}
