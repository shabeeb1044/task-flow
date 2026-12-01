import mongoose, { Document, Model, Schema } from 'mongoose';
import { IUserDocument, toUserDto, UserDto } from './User';

export type ProjectStatus = 'active' | 'on_hold' | 'completed' | 'archived';

export interface IProject {
  title: string;
  description: string;
  status: ProjectStatus;
  owner: mongoose.Types.ObjectId;
  members: mongoose.Types.ObjectId[];
  dueDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IProjectDocument extends IProject, Document {
  _id: mongoose.Types.ObjectId;
}

export interface PopulatedProjectDocument
  extends Omit<IProjectDocument, 'owner' | 'members'> {
  owner: IUserDocument;
  members: IUserDocument[];
}

export interface ProjectDto {
  id: string;
  title: string;
  description: string;
  status: ProjectStatus;
  owner: UserDto;
  members: UserDto[];
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

const projectSchema = new Schema<IProjectDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ['active', 'on_hold', 'completed', 'archived'],
      default: 'active',
      index: true,
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    members: {
      type: [Schema.Types.ObjectId],
      ref: 'User',
      default: [],
      index: true,
    },
    dueDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

projectSchema.index({ updatedAt: -1 });

export function toProjectDto(project: PopulatedProjectDocument): ProjectDto {
  return {
    id: project._id.toString(),
    title: project.title,
    description: project.description,
    status: project.status,
    owner: toUserDto(project.owner),
    members: project.members.map((member) => toUserDto(member)),
    dueDate: project.dueDate ? project.dueDate.toISOString() : null,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}

export const Project: Model<IProjectDocument> =
  mongoose.model<IProjectDocument>('Project', projectSchema);

