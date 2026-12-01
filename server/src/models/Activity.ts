import mongoose, { Document, Model, Schema } from 'mongoose';
import { TaskStatus } from './Task';
import { IUserDocument, toUserDto, UserDto } from './User';

export type ActivityType =
  | 'project_created'
  | 'member_added'
  | 'task_created'
  | 'status_changed'
  | 'comment_added';

export interface IActivity {
  projectId: mongoose.Types.ObjectId;
  taskId?: mongoose.Types.ObjectId;
  actor: mongoose.Types.ObjectId;
  type: ActivityType;
  fromStatus?: TaskStatus;
  toStatus?: TaskStatus;
  message: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IActivityDocument extends IActivity, Document {
  _id: mongoose.Types.ObjectId;
}

export interface PopulatedActivityDocument
  extends Omit<IActivityDocument, 'actor'> {
  actor: IUserDocument;
}

export interface ActivityDto {
  id: string;
  projectId: string;
  taskId?: string;
  actor: UserDto;
  type: ActivityType;
  fromStatus?: TaskStatus;
  toStatus?: TaskStatus;
  message: string;
  createdAt: string;
}

const activitySchema = new Schema<IActivityDocument>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    taskId: {
      type: Schema.Types.ObjectId,
      ref: 'Task',
      index: true,
    },
    actor: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [
        'project_created',
        'member_added',
        'task_created',
        'status_changed',
        'comment_added',
      ],
      required: true,
    },
    fromStatus: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
    },
    toStatus: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
  },
);

activitySchema.index({ projectId: 1, createdAt: -1 });
activitySchema.index({ taskId: 1, createdAt: -1 });

export function toActivityDto(
  activity: PopulatedActivityDocument,
): ActivityDto {
  return {
    id: activity._id.toString(),
    projectId: activity.projectId.toString(),
    ...(activity.taskId ? { taskId: activity.taskId.toString() } : {}),
    actor: toUserDto(activity.actor),
    type: activity.type,
    ...(activity.fromStatus ? { fromStatus: activity.fromStatus } : {}),
    ...(activity.toStatus ? { toStatus: activity.toStatus } : {}),
    message: activity.message,
    createdAt: activity.createdAt.toISOString(),
  };
}

export const Activity: Model<IActivityDocument> =
  mongoose.model<IActivityDocument>('Activity', activitySchema);
