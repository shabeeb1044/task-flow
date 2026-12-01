import mongoose from 'mongoose';
import { PopulatedTaskDocument, Task, TaskDto, toTaskDto } from '../models/Task';
import {
  Activity,
  ActivityDto,
  PopulatedActivityDocument,
  toActivityDto,
} from '../models/Activity';
import { getAccessibleProjectIds } from './project.service';
import { seesOnlyAssignedWork } from '../utils/roles';

export interface DashboardSummaryDto {
  totalProjects: number;
  totalTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  overdueTasks: number;
  assignedToMe: TaskDto[];
  recentActivities: ActivityDto[];
}

interface TaskCountsAggregationResult {
  totalTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  overdueTasks: number;
}

export async function getDashboardSummary(
  userId: string,
  role: 'admin' | 'staff' = 'admin',
): Promise<DashboardSummaryDto> {
  const accessibleProjectIds = await getAccessibleProjectIds(userId);
  const now = new Date();
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const ownWorkOnly = seesOnlyAssignedWork(role);

  const projectIds = ownWorkOnly
    ? await Task.distinct('projectId', {
        projectId: { $in: accessibleProjectIds },
        assignee: userObjectId,
      })
    : accessibleProjectIds;
  const totalProjects = projectIds.length;

  if (totalProjects === 0) {
    return {
      totalProjects: 0,
      totalTasks: 0,
      pendingTasks: 0,
      inProgressTasks: 0,
      completedTasks: 0,
      overdueTasks: 0,
      assignedToMe: [],
      recentActivities: [],
    };
  }

  const taskMatch = ownWorkOnly
    ? { projectId: { $in: projectIds }, assignee: userObjectId }
    : { projectId: { $in: projectIds } };

  const [countsAggregation, assignedDocs, activityDocs] = await Promise.all([
    Task.aggregate<TaskCountsAggregationResult>([
      { $match: taskMatch },
      {
        $group: {
          _id: null,
          totalTasks: { $sum: 1 },
          pendingTasks: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
          },
          inProgressTasks: {
            $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] },
          },
          completedTasks: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          overdueTasks: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$status', 'completed'] },
                    { $ne: ['$deadline', null] },
                    { $lt: ['$deadline', now] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Task.find({
      projectId: { $in: projectIds },
      assignee: userObjectId,
    })
      .sort({ deadline: 1, updatedAt: -1 })
      .limit(10)
      .populate('projectId', 'title')
      .populate('assignee', 'name email role createdAt')
      .populate('createdBy', 'name email role createdAt')
      .exec() as unknown as Promise<PopulatedTaskDocument[]>,
    ownWorkOnly
      ? Promise.resolve([] as PopulatedActivityDocument[])
      : (Activity.find({
          projectId: { $in: projectIds },
        })
          .sort({ createdAt: -1 })
          .limit(10)
          .populate('actor', 'name email role createdAt')
          .exec() as unknown as Promise<PopulatedActivityDocument[]>),
  ]);

  const stats = countsAggregation[0] ?? {
    totalTasks: 0,
    pendingTasks: 0,
    inProgressTasks: 0,
    completedTasks: 0,
    overdueTasks: 0,
  };

  return {
    totalProjects,
    totalTasks: stats.totalTasks,
    pendingTasks: stats.pendingTasks,
    inProgressTasks: stats.inProgressTasks,
    completedTasks: stats.completedTasks,
    overdueTasks: stats.overdueTasks,
    assignedToMe: assignedDocs.map((doc) => toTaskDto(doc)),
    recentActivities: activityDocs.map((doc) => toActivityDto(doc)),
  };
}
