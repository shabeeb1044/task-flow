import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardSkeleton,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  Pagination,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
  type SelectOption,
} from '@/components/common';
import {
  ProjectFormModal,
  type ProjectFormValues,
} from '@/components/projects/ProjectFormModal';
import {
  TaskFormModal,
  type TaskFormValues,
} from '@/components/tasks/TaskFormModal';
import {
  useAddProjectMemberMutation,
  useDeleteProjectMutation,
  useProjectQuery,
  useRemoveProjectMemberMutation,
  useUpdateProjectMutation,
} from '@/hooks/useProjects';
import {
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useProjectTasksQuery,
  useTaskQuery,
  useUpdateTaskMutation,
  useUpdateTaskStatusMutation,
} from '@/hooks/useTasks';
import { useUsersQuery } from '@/hooks/useAuth';
import { useAppSelector } from '@/hooks/useRedux';
import { useDebounce } from '@/hooks/useDebounce';
import { normalizeApiError } from '@/api/axiosClient';
import { canManageTasks, seesOnlyAssignedWork } from '@/utils/roles';
import type {
  AuthUser,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from '@/types/domain.types';
import { SubtaskCountBadge } from '@/components/tasks/SubtaskCountBadge';
import {
  formatDate,
  isTaskOverdue,
  PROJECT_STATUS_META,
  TASK_PRIORITY_META,
} from '@/utils/format';

function flattenTaskTree(
  tasks: readonly TaskItem[],
  depth = 0,
): Array<{ task: TaskItem; depth: number }> {
  const rows: Array<{ task: TaskItem; depth: number }> = [];
  for (const task of tasks) {
    rows.push({ task, depth });
    if (task.subtasks && task.subtasks.length > 0) {
      rows.push(...flattenTaskTree(task.subtasks, depth + 1));
    }
  }
  return rows;
}

const TASK_STATUS_FILTER_OPTIONS: readonly SelectOption[] = [
  { label: 'All statuses', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Completed', value: 'completed' },
];

const INLINE_STATUS_OPTIONS: readonly SelectOption[] = [
  { label: 'Pending', value: 'pending' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Completed', value: 'completed' },
];

const PRIORITY_FILTER_OPTIONS: readonly SelectOption[] = [
  { label: 'All priorities', value: 'all' },
  { label: 'Low', value: 'low' },
  { label: 'Medium', value: 'medium' },
  { label: 'High', value: 'high' },
  { label: 'Urgent', value: 'urgent' },
];

function EditTaskModalHost({
  task,
  members,
  onClose,
}: {
  task: TaskItem;
  members: readonly AuthUser[];
  onClose: () => void;
}) {
  const detailQuery = useTaskQuery(task.id);
  const hydratedTask = detailQuery.data ?? task;
  const isHydrating = detailQuery.isLoading && !detailQuery.data;
  const updateTaskMutation = useUpdateTaskMutation(task.id);

  const handleSubmit = (values: TaskFormValues) => {
    updateTaskMutation.mutate(
      {
        title: values.title,
        description: values.description,
        status: values.status,
        priority: values.priority,
        deadline: values.deadline,
        assignee: values.assignee,
        ...(values.subtasks !== undefined ? { subtasks: values.subtasks } : {}),
      },
      { onSuccess: () => onClose() },
    );
  };

  return (
    <TaskFormModal
      open
      onClose={onClose}
      initialData={hydratedTask}
      projects={[]}
      lockedProjectId={task.projectId}
      projectMembers={members}
      onSubmit={handleSubmit}
      isLoading={updateTaskMutation.isPending || isHydrating}
    />
  );
}

export function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const currentUser = useAppSelector((state) => state.auth.user);
  const canManage = canManageTasks(currentUser?.role);
  const ownWorkOnly = seesOnlyAssignedWork(currentUser?.role);

  const [taskSearch, setTaskSearch] = useState('');
  const [taskStatus, setTaskStatus] = useState<TaskStatus | 'all'>('all');
  const [taskPriority, setTaskPriority] = useState<TaskPriority | 'all'>('all');
  const [taskPage, setTaskPage] = useState(1);

  const [memberEmail, setMemberEmail] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [memberError, setMemberError] = useState<string | undefined>();

  const [isEditProjectOpen, setIsEditProjectOpen] = useState(false);
  const [isDeleteProjectOpen, setIsDeleteProjectOpen] = useState(false);
  const [removingMember, setRemovingMember] = useState<AuthUser | null>(null);

  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [deletingTask, setDeletingTask] = useState<TaskItem | null>(null);

  const debouncedTaskSearch = useDebounce(taskSearch, 400);

  const projectQuery = useProjectQuery(projectId);
  const taskSearchValue = debouncedTaskSearch.trim();
  const tasksQuery = useProjectTasksQuery(projectId, {
    search: taskSearchValue || undefined,
    status: taskStatus,
    priority: taskPriority,
    includeSubtasks: canManage && taskSearchValue.length === 0,
    page: taskPage,
    limit: 10,
  });
  const usersQuery = useUsersQuery('', 1, { enabled: canManage });

  const updateProjectMutation = useUpdateProjectMutation(projectId ?? '');
  const deleteProjectMutation = useDeleteProjectMutation();
  const addMemberMutation = useAddProjectMemberMutation(projectId ?? '');
  const removeMemberMutation = useRemoveProjectMemberMutation(projectId ?? '');

  const createTaskMutation = useCreateTaskMutation();
  const updateTaskStatusMutation = useUpdateTaskStatusMutation();
  const deleteTaskMutation = useDeleteTaskMutation();

  if (projectQuery.isLoading) {
    return (
      <section className="flex flex-col gap-5">
        <CardSkeleton />
        <TableSkeleton rows={5} />
      </section>
    );
  }

  if (projectQuery.isError || !projectQuery.data) {
    return (
      <section className="flex flex-col gap-5">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm text-ink-gray-5 hover:text-ink-gray-8"
        >
          <ArrowLeft strokeWidth={1.5} className="size-4" />
          Back to Projects
        </Link>
        <ErrorState
          title="Unable to load project"
          message={normalizeApiError(projectQuery.error).message}
          onRetry={() => void projectQuery.refetch()}
        />
      </section>
    );
  }

  const project = projectQuery.data;
  const assignableMembers = [
    project.owner,
    ...project.members.filter((member) => member.id !== project.owner.id),
  ];
  const isOwner = currentUser?.id === project.owner.id;
  const statusMeta = PROJECT_STATUS_META[project.status];

  const memberIds = new Set(project.members.map((m) => m.id));
  const candidateUsers = (usersQuery.data?.items ?? []).filter(
    (u) => !memberIds.has(u.id),
  );
  const candidateOptions: SelectOption[] = [
    { label: 'Select a user from workspace...', value: '' },
    ...candidateUsers.map((u) => ({
      label: `${u.name} (${u.email})`,
      value: u.id,
    })),
  ];

  const handleUpdateProject = (values: ProjectFormValues) => {
    updateProjectMutation.mutate(values, {
      onSuccess: () => setIsEditProjectOpen(false),
    });
  };

  const handleDeleteProject = () => {
    deleteProjectMutation.mutate(project.id, {
      onSuccess: () => {
        setIsDeleteProjectOpen(false);
        navigate('/projects', { replace: true });
      },
    });
  };

  const handleAddMember = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedEmail = memberEmail.trim();
    if (!selectedUserId && !trimmedEmail) {
      setMemberError('Select a user or enter a teammate email address');
      return;
    }
    setMemberError(undefined);
    addMemberMutation.mutate(
      selectedUserId ? { userId: selectedUserId } : { email: trimmedEmail },
      {
        onSuccess: () => {
          setSelectedUserId('');
          setMemberEmail('');
        },
      },
    );
  };

  const handleRemoveMember = () => {
    if (!removingMember) {
      return;
    }
    removeMemberMutation.mutate(removingMember.id, {
      onSuccess: () => setRemovingMember(null),
    });
  };

  const handleCreateTask = (values: TaskFormValues) => {
    createTaskMutation.mutate(
      { ...values, projectId: project.id },
      { onSuccess: () => setIsCreateTaskOpen(false) },
    );
  };

  const handleDeleteTask = () => {
    if (!deletingTask) {
      return;
    }
    deleteTaskMutation.mutate(deletingTask.id, {
      onSuccess: () => setDeletingTask(null),
    });
  };

  return (
    <section className="flex flex-col gap-5">
      <Link
        to="/projects"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-ink-gray-5 hover:text-ink-gray-8"
      >
        <ArrowLeft strokeWidth={1.5} className="size-4" />
        Back to Projects
      </Link>

      {/* Project Header Card */}
      <Card>
        <CardHeader bordered>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-3xl font-extrabold text-ink-gray-8">
                  {project.title}
                </h1>
                <Badge theme={statusMeta.theme} size="lg">
                  {statusMeta.label}
                </Badge>
              </div>
              <CardDescription>
                {project.description || 'No description provided.'}
              </CardDescription>
            </div>

            {isOwner && canManage ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setIsEditProjectOpen(true)}
                  leftIcon={<Pencil strokeWidth={1.5} className="size-4" />}
                >
                  Edit
                </Button>
                <Button
                  variant="outline"
                  theme="red"
                  size="md"
                  onClick={() => setIsDeleteProjectOpen(true)}
                  leftIcon={<Trash2 strokeWidth={1.5} className="size-4" />}
                >
                  Delete
                </Button>
              </div>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="flex flex-wrap items-center gap-6 text-sm text-ink-gray-6">
          <span>
            Owner:{' '}
            <strong className="font-medium text-ink-gray-8">
              {project.owner.name}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 font-numeric">
            <Calendar strokeWidth={1.5} className="size-4 text-ink-gray-4" />
            Due {formatDate(project.dueDate)}
          </span>
          <span className="font-numeric">
            Created {formatDate(project.createdAt)}
          </span>
        </CardContent>
      </Card>

      {/* Team Members Card */}
      <Card>
        <CardHeader bordered>
          <CardTitle>Team Members ({project.members.length})</CardTitle>
          <CardDescription>
            {ownWorkOnly
              ? 'People on this project. You can update the status of work assigned to you.'
              : 'Project members can view tasks, update statuses, post comments, and be assigned tasks.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {project.members.map((member) => {
              const memberIsOwner = member.id === project.owner.id;
              return (
                <div
                  key={member.id}
                  className="flex items-center gap-2 rounded-lg border border-outline-gray-1 bg-surface-gray-1 px-3 py-2"
                >
                  <div className="flex size-6 items-center justify-center rounded-full bg-surface-blue-1 text-xs font-semibold text-ink-blue-3">
                    {(member.name.trim()[0] ?? '?').toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink-gray-8">
                      {member.name}
                    </p>
                    <p className="text-xs text-ink-gray-5">{member.email}</p>
                  </div>
                  {memberIsOwner ? (
                    <Badge theme="violet" size="sm">
                      Owner
                    </Badge>
                  ) : isOwner && canManage ? (
                    <Button
                      variant="ghost"
                      theme="red"
                      size="sm"
                      iconOnly
                      aria-label={`Remove ${member.name}`}
                      onClick={() => setRemovingMember(member)}
                    >
                      <UserMinus strokeWidth={1.5} className="size-4" />
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </div>

          {isOwner && canManage ? (
            <form
              onSubmit={handleAddMember}
              className="flex flex-col gap-3 border-t border-outline-gray-1 pt-4 sm:flex-row sm:items-end"
            >
              <FormField
                label="Add existing user"
                htmlFor="member-select"
                className="flex-1"
              >
                <Select
                  id="member-select"
                  value={selectedUserId}
                  options={candidateOptions}
                  onChange={(e) => {
                    setSelectedUserId(e.target.value);
                    if (e.target.value) {
                      setMemberEmail('');
                    }
                    setMemberError(undefined);
                  }}
                />
              </FormField>

              <FormField
                label="Or invite by email"
                htmlFor="member-email"
                error={memberError}
                className="flex-1"
              >
                <Input
                  id="member-email"
                  type="email"
                  placeholder="teammate@company.com"
                  value={memberEmail}
                  error={memberError}
                  onChange={(e) => {
                    setMemberEmail(e.target.value);
                    if (e.target.value) {
                      setSelectedUserId('');
                    }
                    setMemberError(undefined);
                  }}
                />
              </FormField>

              <Button
                type="submit"
                variant="solid"
                theme="blue"
                isLoading={addMemberMutation.isPending}
                leftIcon={<UserPlus strokeWidth={1.5} className="size-4" />}
              >
                Add Member
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>

      {/* Project Tasks Section */}
      <Card>
        <CardHeader bordered>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Project Tasks</CardTitle>
              <CardDescription>
                {ownWorkOnly
                  ? `Your assigned work in ${project.title}.`
                  : `Tasks scoped to ${project.title}.`}
              </CardDescription>
            </div>
            {canManage ? (
              <Button
                variant="solid"
                theme="blue"
                size="md"
                onClick={() => setIsCreateTaskOpen(true)}
                leftIcon={<Plus strokeWidth={1.5} className="size-4" />}
              >
                Add Task
              </Button>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-48 flex-1 sm:max-w-xs">
              <Search
                strokeWidth={1.5}
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-gray-4"
              />
              <Input
                placeholder="Search project tasks..."
                value={taskSearch}
                onChange={(e) => {
                  setTaskSearch(e.target.value);
                  setTaskPage(1);
                }}
                className="ps-8"
              />
            </div>
            <div className="w-40">
              <Select
                aria-label="Filter by status"
                value={taskStatus}
                options={TASK_STATUS_FILTER_OPTIONS}
                onChange={(e) => {
                  setTaskStatus(e.target.value as TaskStatus | 'all');
                  setTaskPage(1);
                }}
              />
            </div>
            <div className="w-40">
              <Select
                aria-label="Filter by priority"
                value={taskPriority}
                options={PRIORITY_FILTER_OPTIONS}
                onChange={(e) => {
                  setTaskPriority(e.target.value as TaskPriority | 'all');
                  setTaskPage(1);
                }}
              />
            </div>
          </div>

          {tasksQuery.isLoading ? (
            <TableSkeleton rows={4} />
          ) : tasksQuery.isError ? (
            <ErrorState
              title="Unable to load project tasks"
              message={normalizeApiError(tasksQuery.error).message}
              onRetry={() => void tasksQuery.refetch()}
            />
          ) : !tasksQuery.data || tasksQuery.data.items.length === 0 ? (
            <EmptyState
              title={
                ownWorkOnly
                  ? 'No work assigned to you in this project'
                  : 'No tasks in this project'
              }
              description={
                ownWorkOnly
                  ? 'Tasks assigned to you in this project will appear here.'
                  : 'Create a task to get started.'
              }
              className="min-h-48"
              action={
                canManage ? (
                  <Button
                    variant="solid"
                    theme="blue"
                    onClick={() => setIsCreateTaskOpen(true)}
                    leftIcon={<Plus strokeWidth={1.5} className="size-4" />}
                  >
                    Add Task
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>{ownWorkOnly ? 'Update' : 'Status'}</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Assignee</TableHead>
                    <TableHead>Deadline</TableHead>
                    {canManage ? (
                      <TableHead className="text-right">Actions</TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {flattenTaskTree(tasksQuery.data.items).map(({ task, depth }) => {
                    const priorityMeta = TASK_PRIORITY_META[task.priority];
                    const overdue = isTaskOverdue(task.deadline, task.status);
                    return (
                      <TableRow key={task.id}>
                        <TableCell className="max-w-xs font-medium text-ink-gray-8">
                          <div
                            className={`flex items-center gap-2 ${
                              depth === 1 ? 'ps-6' : depth >= 2 ? 'ps-12' : ''
                            }`}
                          >
                            {depth > 0 ? (
                              <span
                                className="h-4 w-2.5 shrink-0 rounded-bl border-s border-b border-outline-gray-2"
                                aria-hidden="true"
                              />
                            ) : null}
                            <Link
                              to={`/tasks/${task.id}`}
                              className="truncate hover:text-ink-blue-2 hover:underline"
                            >
                              {task.title}
                            </Link>
                            <SubtaskCountBadge
                              completed={task.completedSubtaskCount}
                              total={task.subtaskCount}
                            />
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="w-36">
                            <Select
                              selectSize="sm"
                              aria-label={`Change status for ${task.title}`}
                              value={task.status}
                              options={INLINE_STATUS_OPTIONS}
                              onChange={(e) =>
                                updateTaskStatusMutation.mutate({
                                  taskId: task.id,
                                  status: e.target.value as TaskStatus,
                                })
                              }
                            />
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge theme={priorityMeta.theme} size="md">
                            {priorityMeta.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {task.assignee ? (
                            <span className="text-sm text-ink-gray-7">
                              {task.assignee.name}
                            </span>
                          ) : (
                            <span className="text-sm text-ink-gray-4">
                              Unassigned
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`font-numeric text-sm ${
                              overdue ? 'font-medium text-ink-red-2' : ''
                            }`}
                          >
                            {formatDate(task.deadline)}
                          </span>
                        </TableCell>
                        {canManage ? (
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                iconOnly
                                aria-label={`Edit ${task.title}`}
                                onClick={() => setEditingTask(task)}
                              >
                                <Pencil strokeWidth={1.5} className="size-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                theme="red"
                                size="sm"
                                iconOnly
                                aria-label={`Delete ${task.title}`}
                                onClick={() => setDeletingTask(task)}
                              >
                                <Trash2 strokeWidth={1.5} className="size-4" />
                              </Button>
                            </div>
                          </TableCell>
                        ) : null}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              <Pagination
                meta={tasksQuery.data.meta}
                onPageChange={setTaskPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      <ProjectFormModal
        open={isEditProjectOpen}
        onClose={() => setIsEditProjectOpen(false)}
        initialData={project}
        onSubmit={handleUpdateProject}
        isLoading={updateProjectMutation.isPending}
      />

      <ConfirmDialog
        open={isDeleteProjectOpen}
        onClose={() => setIsDeleteProjectOpen(false)}
        onConfirm={handleDeleteProject}
        title="Delete project?"
        description={`Are you sure you want to delete "${project.title}"? All tasks, comments, and history in this project will be permanently removed.`}
        confirmLabel="Delete Project"
        isLoading={deleteProjectMutation.isPending}
      />

      <ConfirmDialog
        open={Boolean(removingMember)}
        onClose={() => setRemovingMember(null)}
        onConfirm={handleRemoveMember}
        title="Remove team member?"
        description={`Remove ${removingMember?.name ?? ''} from "${project.title}"? Any tasks assigned to them in this project will be unassigned.`}
        confirmLabel="Remove Member"
        isLoading={removeMemberMutation.isPending}
      />

      <TaskFormModal
        open={isCreateTaskOpen}
        onClose={() => setIsCreateTaskOpen(false)}
        projects={[project]}
        lockedProjectId={project.id}
        projectMembers={assignableMembers}
        onSubmit={handleCreateTask}
        isLoading={createTaskMutation.isPending}
      />

      {editingTask ? (
        <EditTaskModalHost
          task={editingTask}
          members={assignableMembers}
          onClose={() => setEditingTask(null)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleDeleteTask}
        title="Delete task?"
        description={`Permanently delete "${deletingTask?.title ?? ''}" along with its subtasks, comments, and history?`}
        confirmLabel="Delete Task"
        isLoading={deleteTaskMutation.isPending}
      />
    </section>
  );
}

