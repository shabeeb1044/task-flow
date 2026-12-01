import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckSquare,
  Columns3,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  ErrorState,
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
  Tabs,
  type SelectOption,
  type TabItem,
} from '@/components/common';
import {
  TaskFormModal,
  type TaskFormValues,
} from '@/components/tasks/TaskFormModal';
import { SubtaskCountBadge } from '@/components/tasks/SubtaskCountBadge';
import { useProjectsQuery } from '@/hooks/useProjects';
import {
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useTaskQuery,
  useTasksQuery,
  useUpdateTaskMutation,
  useUpdateTaskStatusMutation,
} from '@/hooks/useTasks';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { setTaskViewMode, type TaskViewMode } from '@/store/slices/uiSlice';
import { useDebounce } from '@/hooks/useDebounce';
import { normalizeApiError } from '@/api/axiosClient';
import { canManageTasks, seesOnlyAssignedWork } from '@/utils/roles';
import type {
  ProjectSummary,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from '@/types/domain.types';
import {
  formatDate,
  isTaskOverdue,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
} from '@/utils/format';

const STATUS_FILTER_OPTIONS: readonly SelectOption[] = [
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

const VIEW_TABS: readonly TabItem<TaskViewMode>[] = [
  {
    value: 'list',
    label: 'List',
    icon: <List strokeWidth={1.5} className="size-4" />,
  },
  {
    value: 'board',
    label: 'Board',
    icon: <Columns3 strokeWidth={1.5} className="size-4" />,
  },
];

const BOARD_COLUMNS: readonly TaskStatus[] = [
  'pending',
  'in_progress',
  'completed',
];

function EditTaskModalHost({
  task,
  projects,
  onClose,
}: {
  task: TaskItem;
  projects: readonly ProjectSummary[];
  onClose: () => void;
}) {
  const detailQuery = useTaskQuery(task.id);
  const hydratedTask = detailQuery.data ?? task;
  const isHydrating = detailQuery.isLoading && !detailQuery.data;
  const updateMutation = useUpdateTaskMutation(task.id);
  const project = projects.find((p) => p.id === task.projectId);

  const handleSubmit = (values: TaskFormValues) => {
    updateMutation.mutate(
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
      projects={projects}
      lockedProjectId={task.projectId}
      projectMembers={project?.members}
      onSubmit={handleSubmit}
      isLoading={updateMutation.isPending || isHydrating}
    />
  );
}

export function TasksPage() {
  const dispatch = useAppDispatch();
  const taskViewMode = useAppSelector((state) => state.ui.taskViewMode);
  const currentUser = useAppSelector((state) => state.auth.user);
  const canManage = canManageTasks(currentUser?.role);
  const ownWorkOnly = seesOnlyAssignedWork(currentUser?.role);
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [projectIdFilter, setProjectIdFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>(
    'all',
  );
  const [assignedToMe, setAssignedToMe] = useState(
    searchParams.get('assignedToMe') === 'true',
  );
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [deletingTask, setDeletingTask] = useState<TaskItem | null>(null);

  const debouncedSearch = useDebounce(search, 400);

  const projectsQuery = useProjectsQuery({ page: 1, limit: 100 });
  const tasksQuery = useTasksQuery({
    projectId: projectIdFilter || undefined,
    search: debouncedSearch.trim() || undefined,
    status: statusFilter,
    priority: priorityFilter,
    assignedToMe: ownWorkOnly ? true : assignedToMe,
    page,
    limit: 12,
  });

  const createMutation = useCreateTaskMutation();
  const updateStatusMutation = useUpdateTaskStatusMutation();
  const deleteMutation = useDeleteTaskMutation();

  const projects = projectsQuery.data?.items ?? [];

  const projectFilterOptions: SelectOption[] = useMemo(
    () => [
      { label: 'All projects', value: '' },
      ...projects.map((p) => ({ label: p.title, value: p.id })),
    ],
    [projects],
  );

  const handleToggleAssignedToMe = () => {
    const next = !assignedToMe;
    setAssignedToMe(next);
    setPage(1);
    if (next) {
      setSearchParams({ assignedToMe: 'true' });
    } else {
      setSearchParams({});
    }
  };

  const handleCreate = (values: TaskFormValues) => {
    createMutation.mutate(values, {
      onSuccess: () => setIsCreateOpen(false),
    });
  };

  const handleDelete = () => {
    if (!deletingTask) {
      return;
    }
    deleteMutation.mutate(deletingTask.id, {
      onSuccess: () => setDeletingTask(null),
    });
  };

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold text-ink-gray-8">
            {ownWorkOnly ? 'My work' : 'Tasks'}
          </h1>
          <p className="text-p-base text-ink-gray-5">
            {ownWorkOnly
              ? 'Work assigned to you. Update the status as you make progress.'
              : 'Track priorities, deadlines, assignees, and progress across all your projects.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            items={VIEW_TABS}
            value={taskViewMode}
            onChange={(mode) => dispatch(setTaskViewMode(mode))}
            variant="subtle"
            size="sm"
          />
          {canManage ? (
            <Button
              variant="solid"
              theme="blue"
              size="md"
              disabled={projects.length === 0}
              onClick={() => setIsCreateOpen(true)}
              leftIcon={<Plus strokeWidth={1.5} className="size-4" />}
            >
              New Task
            </Button>
          ) : null}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search
            strokeWidth={1.5}
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-gray-4"
          />
          <Input
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="ps-8"
          />
        </div>

        <div className="w-44">
          <Select
            aria-label="Filter by project"
            value={projectIdFilter}
            options={projectFilterOptions}
            onChange={(e) => {
              setProjectIdFilter(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="w-36">
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            options={STATUS_FILTER_OPTIONS}
            onChange={(e) => {
              setStatusFilter(e.target.value as TaskStatus | 'all');
              setPage(1);
            }}
          />
        </div>

        <div className="w-36">
          <Select
            aria-label="Filter by priority"
            value={priorityFilter}
            options={PRIORITY_FILTER_OPTIONS}
            onChange={(e) => {
              setPriorityFilter(e.target.value as TaskPriority | 'all');
              setPage(1);
            }}
          />
        </div>

        {ownWorkOnly ? null : (
          <Button
            variant={assignedToMe ? 'solid' : 'outline'}
            theme={assignedToMe ? 'blue' : 'gray'}
            size="md"
            onClick={handleToggleAssignedToMe}
            leftIcon={<UserCheck strokeWidth={1.5} className="size-4" />}
          >
            Assigned to me
          </Button>
        )}
      </div>

      {tasksQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : tasksQuery.isError ? (
        <ErrorState
          title="Unable to load tasks"
          message={normalizeApiError(tasksQuery.error).message}
          onRetry={() => void tasksQuery.refetch()}
        />
      ) : !tasksQuery.data || tasksQuery.data.items.length === 0 ? (
        <EmptyState
          title={
            ownWorkOnly
              ? 'No work assigned to you'
              : projects.length === 0
                ? 'Create a project before adding tasks'
                : 'No tasks match your filters'
          }
          description={
            ownWorkOnly
              ? 'When someone assigns a task to you, it will show up here.'
              : projects.length === 0
                ? 'Tasks belong to projects. Create your first project to begin.'
                : 'Adjust your filters or create a new task.'
          }
          icon={<CheckSquare strokeWidth={1.5} className="size-7.5" />}
          action={
            ownWorkOnly ? undefined : projects.length === 0 ? (
              <Link to="/projects">
                <Button variant="solid" theme="blue">
                  Go to Projects
                </Button>
              </Link>
            ) : (
              <Button
                variant="solid"
                theme="blue"
                onClick={() => setIsCreateOpen(true)}
                leftIcon={<Plus strokeWidth={1.5} className="size-4" />}
              >
                New Task
              </Button>
            )
          }
        />
      ) : taskViewMode === 'list' ? (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Task</TableHead>
                <TableHead>Project</TableHead>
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
              {tasksQuery.data.items.map((task) => {
                const priorityMeta = TASK_PRIORITY_META[task.priority];
                const overdue = isTaskOverdue(task.deadline, task.status);
                return (
                  <TableRow key={task.id}>
                    <TableCell className="max-w-xs font-medium text-ink-gray-8">
                      <div className="flex items-center gap-2">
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
                      <Link
                        to={`/projects/${task.projectId}`}
                        className="text-sm text-ink-gray-6 hover:text-ink-blue-2 hover:underline"
                      >
                        {task.projectTitle ?? 'View Project'}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="w-36">
                        <Select
                          selectSize="sm"
                          aria-label={`Change status for ${task.title}`}
                          value={task.status}
                          options={INLINE_STATUS_OPTIONS}
                          onChange={(e) =>
                            updateStatusMutation.mutate({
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
                        {overdue ? ' (Overdue)' : ''}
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

          <Pagination meta={tasksQuery.data.meta} onPageChange={setPage} />
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {BOARD_COLUMNS.map((colStatus) => {
              const colTasks = tasksQuery.data.items.filter(
                (t) => t.status === colStatus,
              );
              const colMeta = TASK_STATUS_META[colStatus];

              return (
                <div
                  key={colStatus}
                  className="flex flex-col gap-3 rounded-xl border border-outline-gray-1 bg-surface-menu-bar p-4"
                >
                  <div className="flex items-center justify-between">
                    <Badge theme={colMeta.theme} size="lg">
                      {colMeta.label}
                    </Badge>
                    <span className="font-numeric text-xs font-medium text-ink-gray-5">
                      {colTasks.length}
                    </span>
                  </div>

                  {colTasks.length === 0 ? (
                    <p className="py-8 text-center text-sm text-ink-gray-4">
                      No tasks in {colMeta.label.toLowerCase()}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {colTasks.map((task) => {
                        const priorityMeta = TASK_PRIORITY_META[task.priority];
                        const overdue = isTaskOverdue(
                          task.deadline,
                          task.status,
                        );
                        return (
                          <Card key={task.id} className="gap-3 py-4">
                            <CardHeader className="px-4">
                              <div className="flex items-start justify-between gap-2">
                                <Link
                                  to={`/tasks/${task.id}`}
                                  className="min-w-0 flex-1"
                                >
                                  <CardTitle className="flex items-center gap-2 text-base hover:text-ink-blue-2">
                                    <span className="truncate">{task.title}</span>
                                    <SubtaskCountBadge
                                      completed={task.completedSubtaskCount}
                                      total={task.subtaskCount}
                                    />
                                  </CardTitle>
                                </Link>
                                <Badge theme={priorityMeta.theme} size="sm">
                                  {priorityMeta.label}
                                </Badge>
                              </div>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-3 px-4">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-gray-5">
                                <span className="truncate">
                                  {task.assignee?.name ?? 'Unassigned'}
                                </span>
                                <span
                                  className={`font-numeric ${
                                    overdue ? 'font-medium text-ink-red-2' : ''
                                  }`}
                                >
                                  {formatDate(task.deadline)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex-1">
                                  <Select
                                    selectSize="sm"
                                    aria-label={`Move ${task.title}`}
                                    value={task.status}
                                    options={INLINE_STATUS_OPTIONS}
                                    onChange={(e) =>
                                      updateStatusMutation.mutate({
                                        taskId: task.id,
                                        status: e.target.value as TaskStatus,
                                      })
                                    }
                                  />
                                </div>
                                {canManage ? (
                                  <>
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
                                  </>
                                ) : null}
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <Pagination meta={tasksQuery.data.meta} onPageChange={setPage} />
        </>
      )}

      <TaskFormModal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        projects={projects}
        onSubmit={handleCreate}
        isLoading={createMutation.isPending}
      />

      {editingTask ? (
        <EditTaskModalHost
          task={editingTask}
          projects={projects}
          onClose={() => setEditingTask(null)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleDelete}
        title="Delete task?"
        description={`Permanently delete "${deletingTask?.title ?? ''}" along with its subtasks, comments, and history?`}
        confirmLabel="Delete Task"
        isLoading={deleteMutation.isPending}
      />
    </section>
  );
}

