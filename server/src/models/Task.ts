import mongoose, { Document, Model, Schema } from 'mongoose';
import { IUserDocument, toUserDto, UserDto } from './User';
import { IProjectDocument } from './Project';

export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface ITask {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  deadline: Date | null;
  projectId: mongoose.Types.ObjectId;
  parentId: mongoose.Types.ObjectId | null;
  assignee: mongoose.Types.ObjectId | null;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITaskDocument extends ITask, Document {
  _id: mongoose.Types.ObjectId;
}

export interface PopulatedTaskDocument
  extends Omit<ITaskDocument, 'assignee' | 'createdBy' | 'projectId'> {
  projectId: mongoose.Types.ObjectId | Pick<IProjectDocument, '_id' | 'title'>;
  assignee: IUserDocument | null;
  createdBy: IUserDocument;
}

export interface TaskDto {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  deadline: string | null;
  projectId: string;
  projectTitle?: string;
  parentId: string | null;
  nestingDepth: number;
  subtaskCount: number;
  completedSubtaskCount: number;
  subtasks?: TaskDto[];
  assignee: UserDto | null;
  createdBy: UserDto;
  createdAt: string;
  updatedAt: string;
}

const taskSchema = new Schema<ITaskDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 3000,
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
      default: 'pending',
      index: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
      index: true,
    },
    deadline: {
      type: Date,
      default: null,
      index: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    parentId: {
      type: Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
      index: true,
    },
    assignee: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

taskSchema.index({ projectId: 1, status: 1, priority: 1 });
taskSchema.index({ projectId: 1, parentId: 1, createdAt: 1 });

function isPopulatedProjectRef(
  value: PopulatedTaskDocument['projectId'],
): value is Pick<IProjectDocument, '_id' | 'title'> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'title' in value &&
    typeof value.title === 'string'
  );
}

export function toTaskDto(task: PopulatedTaskDocument): TaskDto {
  const projectRef = task.projectId;
  const projectId = isPopulatedProjectRef(projectRef)
    ? projectRef._id.toString()
    : projectRef.toString();
  const projectTitle = isPopulatedProjectRef(projectRef)
    ? projectRef.title
    : undefined;

  return {
    id: task._id.toString(),
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    deadline: task.deadline ? task.deadline.toISOString() : null,
    projectId,
    ...(projectTitle !== undefined ? { projectTitle } : {}),
    parentId: task.parentId ? task.parentId.toString() : null,
    nestingDepth: 0,
    subtaskCount: 0,
    completedSubtaskCount: 0,
    assignee: task.assignee ? toUserDto(task.assignee) : null,
    createdBy: toUserDto(task.createdBy),
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

export const Task: Model<ITaskDocument> = mongoose.model<ITaskDocument>(
  'Task',
  taskSchema,
);
