import mongoose, { FilterQuery } from 'mongoose';
import {
  IProjectDocument,
  PopulatedProjectDocument,
  Project,
  ProjectDto,
  toProjectDto,
} from '../models/Project';
import { User, UserRole } from '../models/User';
import { Task } from '../models/Task';
import { Comment } from '../models/Comment';
import { Activity } from '../models/Activity';
import { insertTaskTree, type TaskDraftNode } from './taskTree.service';
import { AppError } from '../utils/AppError';
import { buildPaginationMeta, buildPaginationParams } from '../utils/pagination';
import { escapeRegex } from '../utils/regex';
import { PaginationMeta } from '../types/api.types';
import {
  CreateProjectBody,
  ListProjectsQuery,
  ProjectMemberBody,
  UpdateProjectBody,
} from '../validators/project.validator';

export function isUserProjectMember(
  project: Pick<IProjectDocument, 'owner' | 'members'>,
  userId: string,
): boolean {
  if (project.owner.toString() === userId) {
    return true;
  }
  return project.members.some((memberId) => memberId.toString() === userId);
}

export async function assertProjectAccess(
  projectId: string,
  userId: string,
): Promise<IProjectDocument> {
  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError('Project not found', 404);
  }
  if (!isUserProjectMember(project, userId)) {
    throw new AppError('You do not have access to this project', 403);
  }
  return project;
}

export async function assertProjectOwner(
  projectId: string,
  userId: string,
): Promise<IProjectDocument> {
  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError('Project not found', 404);
  }
  if (project.owner.toString() !== userId) {
    throw new AppError('Only the project owner can perform this action', 403);
  }
  return project;
}

export async function getAccessibleProjectIds(
  userId: string,
): Promise<mongoose.Types.ObjectId[]> {
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const projects = await Project.find({
    $or: [{ owner: userObjectId }, { members: userObjectId }],
  })
    .select('_id')
    .lean();

  return projects.map((p) => p._id);
}

async function populateProjectById(projectId: string): Promise<ProjectDto> {
  const populated = (await Project.findById(projectId)
    .populate('owner', 'name email role createdAt')
    .populate('members', 'name email role createdAt')) as PopulatedProjectDocument | null;

  if (!populated) {
    throw new AppError('Project not found', 404);
  }

  return toProjectDto(populated);
}

export async function createProject(
  userId: string,
  input: CreateProjectBody,
): Promise<ProjectDto> {
  const uniqueMemberIdSet = new Set<string>([userId]);

  if (input.memberIds && input.memberIds.length > 0) {
    const validUsers = await User.find({
      _id: { $in: input.memberIds },
    })
      .select('_id')
      .lean();

    for (const validUser of validUsers) {
      uniqueMemberIdSet.add(validUser._id.toString());
    }
  }

  const memberObjectIds = Array.from(uniqueMemberIdSet).map(
    (id) => new mongoose.Types.ObjectId(id),
  );

  const created = await Project.create({
    title: input.title,
    description: input.description,
    status: input.status,
    owner: new mongoose.Types.ObjectId(userId),
    members: memberObjectIds,
    dueDate: input.dueDate ?? null,
  });

  await Activity.create({
    projectId: created._id,
    actor: new mongoose.Types.ObjectId(userId),
    type: 'project_created',
    message: `Created project "${created.title}"`,
  });

  if (input.tasks && input.tasks.length > 0) {
    try {
      await insertTaskTree(userId, created, input.tasks, null);
    } catch (error) {
      await Promise.all([
        Comment.deleteMany({ projectId: created._id }),
        Activity.deleteMany({ projectId: created._id }),
        Task.deleteMany({ projectId: created._id }),
      ]);
      await created.deleteOne();
      throw error;
    }
  }

  return populateProjectById(created._id.toString());
}

export async function listProjects(
  userId: string,
  query: ListProjectsQuery,
  role: UserRole = 'admin',
): Promise<{ items: ProjectDto[]; meta: PaginationMeta }> {
  const { page, limit, skip } = buildPaginationParams(query.page, query.limit);
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const filter: FilterQuery<IProjectDocument> = {
    $or: [{ owner: userObjectId }, { members: userObjectId }],
  };

  if (role === 'staff') {
    const assignedProjectIds = await Task.distinct('projectId', {
      assignee: userObjectId,
    });
    filter._id = { $in: assignedProjectIds };
  }

  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }

  if (query.search && query.search.length > 0) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    filter.$and = [
      {
        $or: [{ title: safeRegex }, { description: safeRegex }],
      },
    ];
  }

  const [docs, total] = await Promise.all([
    Project.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('owner', 'name email role createdAt')
      .populate('members', 'name email role createdAt')
      .exec() as unknown as Promise<PopulatedProjectDocument[]>,
    Project.countDocuments(filter),
  ]);

  return {
    items: docs.map((doc) => toProjectDto(doc)),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function getProjectById(
  projectId: string,
  userId: string,
  role: UserRole = 'admin',
): Promise<ProjectDto> {
  await assertProjectAccess(projectId, userId);
  if (role === 'staff') {
    const assigned = await Task.exists({
      projectId,
      assignee: new mongoose.Types.ObjectId(userId),
    });
    if (!assigned) {
      throw new AppError(
        'You can only view projects that include your assigned work',
        403,
      );
    }
  }
  return populateProjectById(projectId);
}

export async function updateProject(
  projectId: string,
  userId: string,
  input: UpdateProjectBody,
): Promise<ProjectDto> {
  const project = await assertProjectOwner(projectId, userId);

  if (input.title !== undefined) {
    project.title = input.title;
  }
  if (input.description !== undefined) {
    project.description = input.description;
  }
  if (input.status !== undefined) {
    project.status = input.status;
  }
  if (input.dueDate !== undefined) {
    project.dueDate = input.dueDate;
  }

  if (input.tasks && input.tasks.length > 0) {
    await enrollDraftAssignees(project, input.tasks);
    assertDraftMembers(project, input.tasks);
  }

  await project.save();

  if (input.tasks && input.tasks.length > 0) {
    await insertTaskTree(userId, project, input.tasks, null);
  }

  return populateProjectById(projectId);
}

function collectAssigneeIds(drafts: readonly TaskDraftNode[]): string[] {
  const ids: string[] = [];
  for (const draft of drafts) {
    if (draft.assignee) {
      ids.push(draft.assignee);
    }
    if (draft.subtasks && draft.subtasks.length > 0) {
      ids.push(...collectAssigneeIds(draft.subtasks));
    }
  }
  return ids;
}

async function enrollDraftAssignees(
  project: IProjectDocument,
  drafts: readonly TaskDraftNode[],
): Promise<void> {
  const missing = Array.from(new Set(collectAssigneeIds(drafts))).filter(
    (id) => !isUserProjectMember(project, id),
  );
  if (missing.length === 0) {
    return;
  }

  const users = await User.find({ _id: { $in: missing } })
    .select('_id')
    .lean();
  if (users.length !== missing.length) {
    throw new AppError('Task assignee must be an existing user', 400);
  }

  for (const user of users) {
    project.members.push(user._id);
  }
}

function assertDraftMembers(
  project: Pick<IProjectDocument, 'owner' | 'members'>,
  drafts: readonly TaskDraftNode[],
): void {
  for (const draft of drafts) {
    if (draft.assignee && !isUserProjectMember(project, draft.assignee)) {
      throw new AppError('Task assignee must be a member of the project', 400);
    }
    if (draft.subtasks && draft.subtasks.length > 0) {
      assertDraftMembers(project, draft.subtasks);
    }
  }
}

export async function deleteProject(
  projectId: string,
  userId: string,
): Promise<void> {
  const project = await assertProjectOwner(projectId, userId);

  await Promise.all([
    Comment.deleteMany({ projectId: project._id }),
    Activity.deleteMany({ projectId: project._id }),
    Task.deleteMany({ projectId: project._id }),
  ]);

  await project.deleteOne();
}

export async function addProjectMember(
  projectId: string,
  userId: string,
  input: ProjectMemberBody,
): Promise<ProjectDto> {
  const project = await assertProjectOwner(projectId, userId);

  const memberUser = input.userId
    ? await User.findById(input.userId)
    : await User.findOne({ email: input.email });

  if (!memberUser) {
    throw new AppError('User not found', 404);
  }

  const memberId = memberUser._id.toString();
  if (isUserProjectMember(project, memberId)) {
    throw new AppError('User is already a member of this project', 409);
  }

  project.members.push(memberUser._id);
  await project.save();

  await Activity.create({
    projectId: project._id,
    actor: new mongoose.Types.ObjectId(userId),
    type: 'member_added',
    message: `Added ${memberUser.name} to project "${project.title}"`,
  });

  return populateProjectById(projectId);
}

export async function removeProjectMember(
  projectId: string,
  requesterId: string,
  memberUserId: string,
): Promise<ProjectDto> {
  const project = await assertProjectOwner(projectId, requesterId);

  if (project.owner.toString() === memberUserId) {
    throw new AppError('Cannot remove the project owner', 400);
  }

  const beforeCount = project.members.length;
  project.members = project.members.filter(
    (id) => id.toString() !== memberUserId,
  );

  if (project.members.length === beforeCount) {
    throw new AppError('User is not a member of this project', 404);
  }

  await project.save();

  // Keep invariant intact: unassign any tasks assigned to the removed member
  await Task.updateMany(
    {
      projectId: project._id,
      assignee: new mongoose.Types.ObjectId(memberUserId),
    },
    { $set: { assignee: null } },
  );

  return populateProjectById(projectId);
}
