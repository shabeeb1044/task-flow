import mongoose, { Document, Model, Schema } from 'mongoose';
import { IUserDocument, toUserDto, UserDto } from './User';

export interface IComment {
  taskId: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  author: mongoose.Types.ObjectId;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICommentDocument extends IComment, Document {
  _id: mongoose.Types.ObjectId;
}

export interface PopulatedCommentDocument
  extends Omit<ICommentDocument, 'author'> {
  author: IUserDocument;
}

export interface CommentDto {
  id: string;
  taskId: string;
  projectId: string;
  author: UserDto;
  content: string;
  createdAt: string;
  updatedAt: string;
}

const commentSchema = new Schema<ICommentDocument>(
  {
    taskId: {
      type: Schema.Types.ObjectId,
      ref: 'Task',
      required: true,
      index: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },
  },
  {
    timestamps: true,
  },
);

commentSchema.index({ taskId: 1, createdAt: -1 });

export function toCommentDto(comment: PopulatedCommentDocument): CommentDto {
  return {
    id: comment._id.toString(),
    taskId: comment.taskId.toString(),
    projectId: comment.projectId.toString(),
    author: toUserDto(comment.author),
    content: comment.content,
    createdAt: comment.createdAt.toISOString(),
    updatedAt: comment.updatedAt.toISOString(),
  };
}

export const Comment: Model<ICommentDocument> =
  mongoose.model<ICommentDocument>('Comment', commentSchema);
