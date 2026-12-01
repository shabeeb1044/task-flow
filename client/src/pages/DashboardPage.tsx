import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListTodo,
  PlayCircle,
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
  EmptyState,
  ErrorState,
  TableSkeleton,
} from '@/components/common';
import { useDashboardSummaryQuery } from '@/hooks/useDashboard';
import { useAppSelector } from '@/hooks/useRedux';
import { normalizeApiError } from '@/api/axiosClient';
import { seesOnlyAssignedWork } from '@/utils/roles';
import {
  formatDate,
  formatDateTime,
  isTaskOverdue,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
} from '@/utils/format';

export function DashboardPage() {
  const currentUser = useAppSelector((state) => state.auth.user);
  const ownWorkOnly = seesOnlyAssignedWork(currentUser?.role);
  const { data, isLoading, isError, error, refetch } =
    useDashboardSummaryQuery();

  if (isLoading) {
    return (
      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold text-ink-gray-8">Dashboard</h1>
          <p className="text-p-base text-ink-gray-5">
            {ownWorkOnly
              ? 'Your assigned work and deadlines.'
              : 'Live overview of your projects, tasks, deadlines, and recent activity.'}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <CardSkeleton key={idx} />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <TableSkeleton rows={4} />
          <TableSkeleton rows={4} />
        </div>
      </section>
    );
  }

  if (isError || !data) {
    return (
      <section className="flex flex-col gap-5">
        <h1 className="text-3xl font-extrabold text-ink-gray-8">Dashboard</h1>
        <ErrorState
          title="Unable to load dashboard analytics"
          message={normalizeApiError(error).message}
          onRetry={() => void refetch()}
        />
      </section>
    );
  }

  const statCards = [
    {
      label: ownWorkOnly ? 'My Projects' : 'Total Projects',
      value: data.totalProjects,
      icon: FolderKanban,
      accent: 'text-ink-blue-2 bg-surface-blue-1',
    },
    {
      label: ownWorkOnly ? 'My Tasks' : 'Total Tasks',
      value: data.totalTasks,
      icon: ListTodo,
      accent: 'text-ink-gray-7 bg-surface-gray-2',
    },
    {
      label: 'Pending',
      value: data.pendingTasks,
      icon: Clock,
      accent: 'text-ink-amber-2 bg-surface-amber-1',
    },
    {
      label: 'In Progress',
      value: data.inProgressTasks,
      icon: PlayCircle,
      accent: 'text-ink-blue-2 bg-surface-blue-1',
    },
    {
      label: 'Completed',
      value: data.completedTasks,
      icon: CheckCircle2,
      accent: 'text-ink-green-2 bg-surface-green-1',
    },
    {
      label: 'Overdue',
      value: data.overdueTasks,
      icon: AlertCircle,
      accent:
        data.overdueTasks > 0
          ? 'text-ink-red-2 bg-surface-red-1'
          : 'text-ink-gray-6 bg-surface-gray-2',
    },
  ] as const;

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold text-ink-gray-8">Dashboard</h1>
          <p className="text-p-base text-ink-gray-5">
            {ownWorkOnly
              ? 'Counts and deadlines for work assigned to you.'
              : 'Real-time metrics across all projects you own or belong to.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {ownWorkOnly ? null : (
            <Link to="/projects">
              <Button variant="outline" size="md">
                View Projects
              </Button>
            </Link>
          )}
          <Link to="/tasks">
            <Button variant="solid" theme="blue" size="md">
              {ownWorkOnly ? 'View my work' : 'View Tasks'}
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Stat Grid (UIUX.md StatContainer + numeric font) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="flex flex-col gap-3 rounded-xl border border-outline-gray-1 bg-surface-cards p-4 shadow-elevation-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-2xs font-medium tracking-wide text-ink-gray-5 uppercase">
                  {stat.label}
                </span>
                <span
                  className={`flex size-7 items-center justify-center rounded ${stat.accent}`}
                >
                  <Icon strokeWidth={1.5} className="size-4" />
                </span>
              </div>
              <span className="font-numeric text-3xl font-bold text-ink-gray-8">
                {stat.value}
              </span>
            </div>
          );
        })}
      </div>

      <div
        className={`grid grid-cols-1 gap-5 ${ownWorkOnly ? '' : 'lg:grid-cols-2'}`}
      >
        {/* Tasks Assigned to Logged-in User */}
        <Card>
          <CardHeader bordered>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>Assigned to Me</CardTitle>
                <CardDescription>
                  {ownWorkOnly
                    ? 'Only the work assigned to you.'
                    : 'Tasks currently assigned to you across accessible projects.'}
                </CardDescription>
              </div>
              <Link to="/tasks?assignedToMe=true">
                <Button
                  variant="ghost"
                  size="sm"
                  rightIcon={<ArrowRight strokeWidth={1.5} className="size-3.5" />}
                >
                  See all
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {data.assignedToMe.length === 0 ? (
              <EmptyState
                title="No tasks assigned to you"
                description="Tasks assigned to your account will appear here."
                className="min-h-48"
              />
            ) : (
              <div className="flex flex-col divide-y divide-outline-gray-1">
                {data.assignedToMe.map((task) => {
                  const overdue = isTaskOverdue(task.deadline, task.status);
                  const statusMeta = TASK_STATUS_META[task.status];
                  const priorityMeta = TASK_PRIORITY_META[task.priority];
                  return (
                    <Link
                      key={task.id}
                      to={`/tasks/${task.id}`}
                      className="flex items-center justify-between gap-3 py-3 transition-colors duration-150 hover:bg-surface-gray-1 -mx-2 px-2 rounded"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-medium text-ink-gray-8">
                          {task.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-gray-5">
                          {task.projectTitle ? (
                            <span className="truncate">{task.projectTitle}</span>
                          ) : null}
                          <span
                            className={`font-numeric ${overdue ? 'font-medium text-ink-red-2' : ''}`}
                          >
                            Due {formatDate(task.deadline)}
                            {overdue ? ' (Overdue)' : ''}
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge theme={priorityMeta.theme} size="sm">
                          {priorityMeta.label}
                        </Badge>
                        <Badge theme={statusMeta.theme} size="sm">
                          {statusMeta.label}
                        </Badge>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {ownWorkOnly ? null : (
        <Card>
          <CardHeader bordered>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>
                  Latest project creations, status updates, and comments.
                </CardDescription>
              </div>
              <Activity strokeWidth={1.5} className="size-4 text-ink-gray-4" />
            </div>
          </CardHeader>
          <CardContent>
            {data.recentActivities.length === 0 ? (
              <EmptyState
                title="No activity yet"
                description="Create a project or task to start tracking team activity."
                className="min-h-48"
              />
            ) : (
              <div className="flex flex-col divide-y divide-outline-gray-1">
                {data.recentActivities.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-start gap-3 py-3"
                  >
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-gray-2 text-xs font-semibold text-ink-gray-7">
                      {(activity.actor.name.trim()[0] ?? '?').toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-p-sm text-ink-gray-7">
                        <strong className="font-medium text-ink-gray-8">
                          {activity.actor.name}
                        </strong>{' '}
                        {activity.message}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        {activity.fromStatus && activity.toStatus ? (
                          <div className="flex items-center gap-1">
                            <Badge
                              theme={TASK_STATUS_META[activity.fromStatus].theme}
                              size="sm"
                            >
                              {TASK_STATUS_META[activity.fromStatus].label}
                            </Badge>
                            <span className="text-xs text-ink-gray-4">→</span>
                            <Badge
                              theme={TASK_STATUS_META[activity.toStatus].theme}
                              size="sm"
                            >
                              {TASK_STATUS_META[activity.toStatus].label}
                            </Badge>
                          </div>
                        ) : null}
                        <span className="font-numeric text-xs text-ink-gray-4">
                          {formatDateTime(activity.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        )}
      </div>
    </section>
  );
}

