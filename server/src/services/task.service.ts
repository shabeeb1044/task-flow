import mongoose, { FilterQuery } from 'mongoose';
import {
  ITaskDocument,
  PopulatedTaskDocument,
  Task,
  TaskDto,
  TaskStatus,
  toTaskDto,
} from '../models/Task';
import { Comment } from '../models/Comment';
import { Activity } from '../models/Activity';
import { IProjectDocument } from '../models/Project';
import { UserRole } from '../models/User';
import {
  assertProjectAccess,
  getAccessibleProjectIds,
  isUserProjectMember,
} from './project.service';
import {
  collectDescendantTaskIds,
  getTaskNestingDepth,
  insertTaskTree,
  MAX_TASK_NESTING_DEPTH,
  type TaskDraftNode,
} from './taskTree.service';
import { AppError } from '../utils/AppError';
import { buildPaginationMeta, buildPaginationParams } from '../utils/pagination';
import { escapeRegex } from '../utils/regex';
import { PaginationMeta } from '../types/api.types';
import {
  CreateTaskBody,
  ListTasksQuery,
  UpdateTaskBody,
} from '../validators/task.validator';

const TOP_LEVEL_PARENT_FILTER: FilterQuery<ITaskDocument> = {
  $or: [{ parentId: null }, { parentId: { $exists: false } }],
};

function assertAssigneeInProject(
  project: Pick<IProjectDocument, 'owner' | 'members'>,
  assigneeId: string | null | undefined,
): void {
  if (!assigneeId) {
    return;
  }
  if (!isUserProjectMember(project, assigneeId)) {
    throw new AppError('Task assignee must be a member of the project', 400);
  }
}

function assertDraftAssignees(
  project: Pick<IProjectDocument, 'owner' | 'members'>,
  drafts: readonly TaskDraftNode[],
): void {
  for (const draft of drafts) {
    assertAssigneeInProject(project, draft.assignee);
    if (draft.subtasks && draft.subtasks.length > 0) {
      assertDraftAssignees(project, draft.subtasks);
    }
  }
}

async function deleteTaskAndDescendants(
  rootId: mongoose.Types.ObjectId,
): Promise<void> {
  const descendantIds = await collectDescendantTaskIds(rootId);
  const taskIds = [rootId, ...descendantIds];
  await Promise.all([
    Comment.deleteMany({ taskId: { $in: taskIds } }),
    Activity.deleteMany({ taskId: { $in: taskIds } }),
    Task.deleteMany({ _id: { $in: taskIds } }),
  ]);
}

async function syncDirectSubtasks(
  userId: string,
  project: IProjectDocument,
  parent: ITaskDocument,
  incoming: NonNullable<UpdateTaskBody['subtasks']>,
): Promise<void> {
  const parentDepth = await getTaskNestingDepth(parent);
  if (incoming.length > 0 && parentDepth >= MAX_TASK_NESTING_DEPTH) {
    throw new AppError('Maximum subtask nesting depth reached', 400);
  }

  const existingChildren = await Task.find({ parentId: parent._id }).select(
    '_id',
  );
  const keepIds = new Set(
    incoming
      .map((item) => item.id)
      .filter((id): id is string => Boolean(id)),
  );

  for (const child of existingChildren) {
    if (!keepIds.has(child._id.toString())) {
      await deleteTaskAndDescendants(child._id);
    }
  }

  for (const item of incoming) {
    assertAssigneeInProject(project, item.assignee);

    if (item.id) {
      const existing = await Task.findById(item.id);
      if (
        !existing ||
        existing.parentId?.toString() !== parent._id.toString()
      ) {
        throw new AppError('Subtask does not belong to this task', 400);
      }

      existing.title = item.title;
      if (item.description !== undefined) {
        existing.description = item.description;
      }
      if (item.status !== undefined) {
        existing.status = item.status;
      }
      if (item.priority !== undefined) {
        existing.priority = item.priority;
      }
      if (item.deadline !== undefined) {
        existing.deadline = item.deadline;
      }
      if (item.assignee !== undefined) {
        existing.assignee = item.assignee
          ? new mongoose.Types.ObjectId(item.assignee)
          : null;
      }
      await existing.save();
      continue;
    }

    await insertTaskTree(
      userId,
      project,
      [
        {
          title: item.title,
          description: item.description,
          status: item.status,
          priority: item.priority,
          deadline: item.deadline,
          assignee: item.assignee,
        },
      ],
      parent._id,
    );
  }
}

interface SubtaskStatRow {
  _id: mongoose.Types.ObjectId;
  subtaskCount: number;
  completedSubtaskCount: number;
}

async function withSubtaskStats(
  tasks: TaskDto[],
  assigneeId?: string,
): Promise<TaskDto[]> {
  if (tasks.length === 0) {
    return tasks;
  }

  const ids = tasks.map((task) => new mongoose.Types.ObjectId(task.id));
  const match: FilterQuery<ITaskDocument> = {
    parentId: { $in: ids },
  };
  if (assigneeId) {
    match.assignee = new mongoose.Types.ObjectId(assigneeId);
  }
  const stats = (await Task.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$parentId',
        subtaskCount: { $sum: 1 },
        completedSubtaskCount: {
          $sum: {
            $cond: [{ $eq: ['$status', 'completed'] }, 1, 0],
          },
        },
      },
    },
  ])) as SubtaskStatRow[];

  const statsByParent = new Map(
    stats.map((row) => [row._id.toString(), row] as const),
  );

  return tasks.map((task) => {
    const row = statsByParent.get(task.id);
    return {
      ...task,
      subtaskCount: row?.subtaskCount ?? 0,
      completedSubtaskCount: row?.completedSubtaskCount ?? 0,
    };
  });
}

async function findPopulatedTasks(
  filter: FilterQuery<ITaskDocument>,
  sort: Record<string, 1 | -1>,
): Promise<PopulatedTaskDocument[]> {
  return Task.find(filter)
    .sort(sort)
    .populate('projectId', 'title')
    .populate('assignee', 'name email role createdAt')
    .populate('createdBy', 'name email role createdAt')
    .exec() as unknown as Promise<PopulatedTaskDocument[]>;
}

async function loadNestedSubtasks(
  parents: TaskDto[],
  remainingDepth: number,
  assigneeId?: string,
): Promise<TaskDto[]> {
  if (parents.length === 0 || remainingDepth <= 0) {
    return parents.map((parent) => ({
      ...parent,
      subtasks: parent.subtasks ?? [],
    }));
  }

  const parentIds = parents.map((parent) => new mongoose.Types.ObjectId(parent.id));
  const childFilter: FilterQuery<ITaskDocument> = {
    parentId: { $in: parentIds },
  };
  if (assigneeId) {
    childFilter.assignee = new mongoose.Types.ObjectId(assigneeId);
  }
  const childDocs = await findPopulatedTasks(childFilter, { createdAt: 1 });
  const parentDepthById = new Map(
    parents.map((parent) => [parent.id, parent.nestingDepth ?? 0] as const),
  );
  const childDtos = (
    await withSubtaskStats(
      childDocs.map((doc) => toTaskDto(doc)),
      assigneeId,
    )
  ).map((child) => ({
    ...child,
    nestingDepth: (child.parentId ? (parentDepthById.get(child.parentId) ?? 0) : 0) + 1,
  }));
  const nestedChildren = await loadNestedSubtasks(
    childDtos,
    remainingDepth - 1,
    assigneeId,
  );

  const childrenByParent = new Map<string, TaskDto[]>();
  for (const child of nestedChildren) {
    if (!child.parentId) {
      continue;
    }
    const siblings = childrenByParent.get(child.parentId) ?? [];
    siblings.push(child);
    childrenByParent.set(child.parentId, siblings);
  }

  return parents.map((parent) => ({
    ...parent,
    subtasks: childrenByParent.get(parent.id) ?? [],
  }));
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
};

async function populateTaskById(taskId: string): Promise<TaskDto> {
  const populated = (await Task.findById(taskId)
    .populate('projectId', 'title')
    .populate('assignee', 'name email role createdAt')
    .populate('createdBy', 'name email role createdAt')) as PopulatedTaskDocument | null;

  if (!populated) {
    throw new AppError('Task not found', 404);
  }

  const [dto] = await withSubtaskStats([toTaskDto(populated)]);
  if (!dto) {
    throw new AppError('Task not found', 404);
  }
  dto.nestingDepth = await getTaskNestingDepth(populated);
  return dto;
}

export async function assertTaskAccess(
  taskId: string,
  userId: string,
  role?: UserRole,
): Promise<ITaskDocument> {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new AppError('Task not found', 404);
  }

  await assertProjectAccess(task.projectId.toString(), userId);

  if (role === 'staff' && task.assignee?.toString() !== userId) {
    throw new AppError('You can only access work assigned to you', 403);
  }

  return task;
}

async function presentTask(
  taskId: string,
  assigneeId?: string,
): Promise<TaskDto> {
  const dto = await populateTaskById(taskId);
  const [counted] = await withSubtaskStats([dto], assigneeId);
  const [withChildren] = await loadNestedSubtasks(
    [counted ?? dto],
    MAX_TASK_NESTING_DEPTH,
    assigneeId,
  );
  if (!withChildren) {
    throw new AppError('Task not found', 404);
  }
  return withChildren;
}

export async function createTask(
  userId: string,
  input: CreateTaskBody,
): Promise<TaskDto> {
  const project = await assertProjectAccess(input.projectId, userId);

  assertAssigneeInProject(project, input.assignee);
  if (input.subtasks && input.subtasks.length > 0) {
    assertDraftAssignees(project, input.subtasks);
  }

  let parentId: mongoose.Types.ObjectId | null = null;
  if (input.parentId) {
    const parent = await Task.findById(input.parentId);
    if (!parent) {
      throw new AppError('Parent task not found', 404);
    }
    if (parent.projectId.toString() !== project._id.toString()) {
      throw new AppError(
        'Subtask must belong to the same project as its parent',
        400,
      );
    }
    const parentDepth = await getTaskNestingDepth(parent);
    if (parentDepth >= MAX_TASK_NESTING_DEPTH) {
      throw new AppError('Maximum subtask nesting depth reached', 400);
    }
    parentId = parent._id;
  }

  const created = await Task.create({
    title: input.title,
    description: input.description,
    status: input.status,
    priority: input.priority,
    deadline: input.deadline ?? null,
    projectId: project._id,
    parentId,
    assignee: input.assignee ? new mongoose.Types.ObjectId(input.assignee) : null,
    createdBy: new mongoose.Types.ObjectId(userId),
  });

  await Activity.create({
    projectId: project._id,
    taskId: created._id,
    actor: new mongoose.Types.ObjectId(userId),
    type: 'task_created',
    toStatus: created.status,
    message: parentId
      ? `Created subtask "${created.title}"`
      : `Created task "${created.title}"`,
  });

  if (input.subtasks && input.subtasks.length > 0) {
    await insertTaskTree(userId, project, input.subtasks, created._id);
  }

  const createdDto = await populateTaskById(created._id.toString());
  const [withChildren] = await loadNestedSubtasks([createdDto], MAX_TASK_NESTING_DEPTH);
  if (!withChildren) {
    throw new AppError('Task not found', 404);
  }
  return withChildren;
}

export async function listTasks(
  userId: string,
  query: ListTasksQuery,
): Promise<{ items: TaskDto[]; meta: PaginationMeta }> {
  const { page, limit, skip } = buildPaginationParams(query.page, query.limit);

  let allowedProjectIds: mongoose.Types.ObjectId[];
  if (query.projectId) {
    const project = await assertProjectAccess(query.projectId, userId);
    allowedProjectIds = [project._id];
  } else {
    allowedProjectIds = await getAccessibleProjectIds(userId);
  }

  if (allowedProjectIds.length === 0) {
    return {
      items: [],
      meta: buildPaginationMeta(page, limit, 0),
    };
  }

  const filter: FilterQuery<ITaskDocument> = {
    projectId: { $in: allowedProjectIds },
  };

  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }

  if (query.priority && query.priority !== 'all') {
    filter.priority = query.priority;
  }

  if (query.assignedToMe) {
    filter.assignee = new mongoose.Types.ObjectId(userId);
  } else if (query.assignee) {
    filter.assignee = new mongoose.Types.ObjectId(query.assignee);
  }

  if (query.overdue) {
    filter.deadline = { $lt: new Date(), $ne: null };
    if (!filter.status) {
      filter.status = { $ne: 'completed' };
    }
  }

  const extraFilters: FilterQuery<ITaskDocument>[] = [];

  if (query.search && query.search.length > 0) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    extraFilters.push({
      $or: [{ title: safeRegex }, { description: safeRegex }],
    });
  }

  const includeTree = Boolean(query.includeSubtasks);
  const hasScopedMatch =
    Boolean(query.search) ||
    Boolean(query.assignedToMe) ||
    Boolean(query.assignee);
  const parentIdFilter = query.parentId;

  if (includeTree && !query.assignedToMe) {
    extraFilters.push(TOP_LEVEL_PARENT_FILTER);
  } else if (parentIdFilter && parentIdFilter !== 'all' && parentIdFilter !== 'none') {
    extraFilters.push({ parentId: new mongoose.Types.ObjectId(parentIdFilter) });
  } else if (parentIdFilter !== 'all' && !hasScopedMatch) {
    extraFilters.push(TOP_LEVEL_PARENT_FILTER);
  }

  if (extraFilters.length > 0) {
    filter.$and = extraFilters;
  }

  const [docs, total] = await Promise.all([
    Task.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('projectId', 'title')
      .populate('assignee', 'name email role createdAt')
      .populate('createdBy', 'name email role createdAt')
      .exec() as unknown as Promise<PopulatedTaskDocument[]>,
    Task.countDocuments(filter),
  ]);

  const assigneeScope = query.assignedToMe ? userId : undefined;
  const withCounts = await withSubtaskStats(
    docs.map((doc) => toTaskDto(doc)),
    assigneeScope,
  );
  const items =
    includeTree && !query.assignedToMe
      ? await loadNestedSubtasks(
          withCounts,
          MAX_TASK_NESTING_DEPTH,
          assigneeScope,
        )
      : withCounts;

  return {
    items,
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function getTaskById(
  taskId: string,
  userId: string,
  role?: UserRole,
): Promise<TaskDto> {
  await assertTaskAccess(taskId, userId, role);
  return presentTask(taskId, role === 'staff' ? userId : undefined);
}

export async function updateTask(
  taskId: string,
  userId: string,
  input: UpdateTaskBody,
  role?: UserRole,
): Promise<TaskDto> {
  if (role === 'staff') {
    const changesMoreThanStatus =
      input.title !== undefined ||
      input.description !== undefined ||
      input.priority !== undefined ||
      input.deadline !== undefined ||
      input.assignee !== undefined ||
      input.subtasks !== undefined;
    if (changesMoreThanStatus || input.status === undefined) {
      throw new AppError(
        'You can only update the status of work assigned to you',
        403,
      );
    }
  }

  const task = await assertTaskAccess(taskId, userId, role);
  const project = await assertProjectAccess(task.projectId.toString(), userId);

  assertAssigneeInProject(project, input.assignee);

  const previousStatus = task.status;

  if (input.title !== undefined) {
    task.title = input.title;
  }
  if (input.description !== undefined) {
    task.description = input.description;
  }
  if (input.status !== undefined) {
    task.status = input.status;
  }
  if (input.priority !== undefined) {
    task.priority = input.priority;
  }
  if (input.deadline !== undefined) {
    task.deadline = input.deadline;
  }
  if (input.assignee !== undefined) {
    task.assignee = input.assignee
      ? new mongoose.Types.ObjectId(input.assignee)
      : null;
  }

  await task.save();

  if (input.subtasks) {
    await syncDirectSubtasks(userId, project, task, input.subtasks);
  }

  if (input.status !== undefined && previousStatus !== task.status) {
    await Activity.create({
      projectId: task.projectId,
      taskId: task._id,
      actor: new mongoose.Types.ObjectId(userId),
      type: 'status_changed',
      fromStatus: previousStatus,
      toStatus: task.status,
      message: `Changed status of "${task.title}" from ${STATUS_LABELS[previousStatus]} to ${STATUS_LABELS[task.status]}`,
    });
  }

  return presentTask(taskId, role === 'staff' ? userId : undefined);
}

export async function updateTaskStatus(
  taskId: string,
  userId: string,
  status: TaskStatus,
  role?: UserRole,
): Promise<TaskDto> {
  return updateTask(taskId, userId, { status }, role);
}

export async function deleteTask(
  taskId: string,
  userId: string,
): Promise<void> {
  const task = await assertTaskAccess(taskId, userId);
  await deleteTaskAndDescendants(task._id);
}
