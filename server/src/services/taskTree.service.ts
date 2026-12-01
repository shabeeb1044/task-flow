import mongoose from 'mongoose';
import { Activity } from '../models/Activity';
import { IProjectDocument } from '../models/Project';
import { ITaskDocument, Task, TaskPriority, TaskStatus } from '../models/Task';

export const MAX_TASK_NESTING_DEPTH = 2;

export interface TaskDraftNode {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  deadline?: Date | null;
  assignee?: string | null;
  subtasks?: TaskDraftNode[];
}

export async function getTaskNestingDepth(
  task: Pick<ITaskDocument, 'parentId'>,
): Promise<number> {
  let depth = 0;
  let currentParentId: mongoose.Types.ObjectId | null = task.parentId;
  const seen = new Set<string>();

  while (currentParentId) {
    const id = currentParentId.toString();
    if (seen.has(id)) {
      break;
    }
    seen.add(id);
    depth += 1;
    const parent = await Task.findById(currentParentId).select('parentId');
    currentParentId = parent?.parentId ?? null;
  }

  return depth;
}

export async function collectDescendantTaskIds(
  rootId: mongoose.Types.ObjectId,
): Promise<mongoose.Types.ObjectId[]> {
  const collected: mongoose.Types.ObjectId[] = [];
  let frontier: mongoose.Types.ObjectId[] = [rootId];

  while (frontier.length > 0) {
    const children = await Task.find({ parentId: { $in: frontier } })
      .select('_id')
      .lean();
    const childIds = children.map((child) => child._id);
    collected.push(...childIds);
    frontier = childIds;
  }

  return collected;
}

export async function insertTaskTree(
  userId: string,
  project: Pick<IProjectDocument, '_id'>,
  drafts: readonly TaskDraftNode[],
  parentId: mongoose.Types.ObjectId | null,
): Promise<number> {
  const actor = new mongoose.Types.ObjectId(userId);
  let createdCount = 0;

  for (const draft of drafts) {
    const created = await Task.create({
      title: draft.title,
      description: draft.description ?? '',
      status: draft.status ?? 'pending',
      priority: draft.priority ?? 'medium',
      deadline: draft.deadline ?? null,
      projectId: project._id,
      parentId,
      assignee: draft.assignee
        ? new mongoose.Types.ObjectId(draft.assignee)
        : null,
      createdBy: actor,
    });
    createdCount += 1;

    await Activity.create({
      projectId: project._id,
      taskId: created._id,
      actor,
      type: 'task_created',
      toStatus: created.status,
      message: parentId
        ? `Created subtask "${created.title}"`
        : `Created task "${created.title}"`,
    });

    if (draft.subtasks && draft.subtasks.length > 0) {
      createdCount += await insertTaskTree(
        userId,
        project,
        draft.subtasks,
        created._id,
      );
    }
  }

  return createdCount;
}
