import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IDepartment {
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IDepartmentDocument extends IDepartment, Document {
  _id: mongoose.Types.ObjectId;
}

export interface DepartmentDto {
  id: string;
  name: string;
  createdAt: string;
}

const departmentSchema = new Schema<IDepartmentDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
      unique: true,
    },
  },
  {
    timestamps: true,
  },
);

export function toDepartmentDto(
  department: Pick<IDepartmentDocument, '_id' | 'name' | 'createdAt'>,
): DepartmentDto {
  return {
    id: department._id.toString(),
    name: department.name,
    createdAt: department.createdAt.toISOString(),
  };
}

export const Department: Model<IDepartmentDocument> =
  mongoose.model<IDepartmentDocument>('Department', departmentSchema);
