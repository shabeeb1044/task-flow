import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  FolderKanban,
  History,
  MessageSquare,
  Pencil,
  Send,
  Trash2,
  User,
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
  Pagination,
  Select,
  TableSkeleton,
  Textarea,
  type SelectOption,
} from '@/components/common';
import {
  TaskFormModal,
  type TaskFormValues,
} from '@/components/tasks/TaskFormModal';
import { TaskSubtaskSection } from '@/components/tasks/TaskSubtaskSection';
import { useProjectQuery } from '@/hooks/useProjects';
import { useAppSelector } from '@/hooks/useRedux';
import { canManageTasks, seesOnlyAssignedWork } from '@/utils/roles';
import {
  useDeleteTaskMutation,
  useTaskQuery,
  useUpdateTaskMutation,
  useUpdateTaskStatusMutation,
} from '@/hooks/useTasks';
import {
  useCreateCommentMutation,
  useTaskCommentsQuery,
  useTaskHistoryQuery,
} from '@/hooks/useComments';
import { normalizeApiError } from '@/api/axiosClient';
import type { TaskStatus } from '@/types/domain.types';
import {
  formatDate,
  formatDateTime,
  isTaskOverdue,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
} from '@/utils/format';

const STATUS_OPTIONS: readonly SelectOption[] = [
  { label: 'Pending', value: 'pending' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Completed', value: 'completed' },
];

export function TaskDetailsPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const currentUser = useAppSelector((state) => state.auth.user);
  const canManage = canManageTasks(currentUser?.role);
  const ownWorkOnly = seesOnlyAssignedWork(currentUser?.role);

  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState<string | undefined>();
  const [commentsPage, setCommentsPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const taskQuery = useTaskQuery(taskId);
  const projectQuery = useProjectQuery(taskQuery.data?.projectId);
  const commentsQuery = useTaskCommentsQuery(taskId, commentsPage, canManage);
  const historyQuery = useTaskHistoryQuery(taskId, historyPage, canManage);

  const updateTaskMutation = useUpdateTaskMutation(taskId ?? '');
  const updateStatusMutation = useUpdateTaskStatusMutation();
  const deleteTaskMutation = useDeleteTaskMutation();
  const createCommentMutation = useCreateCommentMutation(taskId ?? '');

  if (taskQuery.isLoading) {
    return (
      <section className="flex flex-col gap-5">
        <CardSkeleton />
        <TableSkeleton rows={4} />
      </section>
    );
  }

  if (taskQuery.isError || !taskQuery.data) {
    return (
      <section className="flex flex-col gap-5">
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 text-sm text-ink-gray-5 hover:text-ink-gray-8"
        >
          <ArrowLeft strokeWidth={1.5} className="size-4" />
          Back to Tasks
        </Link>
        <ErrorState
          title="Unable to load task details"
          message={normalizeApiError(taskQuery.error).message}
          onRetry={() => void taskQuery.refetch()}
        />
      </section>
    );
  }

  const task = taskQuery.data;
  const statusMeta = TASK_STATUS_META[task.status];
  const priorityMeta = TASK_PRIORITY_META[task.priority];
  const overdue = isTaskOverdue(task.deadline, task.status);

  const handleUpdateTask = (values: TaskFormValues) => {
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
      { onSuccess: () => setIsEditOpen(false) },
    );
  };

  const handleDeleteTask = () => {
    deleteTaskMutation.mutate(task.id, {
      onSuccess: () => {
        setIsDeleteOpen(false);
        navigate('/tasks', { replace: true });
      },
    });
  };

  const handleCommentSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) {
      setCommentError('Please enter a comment before posting');
      return;
    }
    setCommentError(undefined);
    createCommentMutation.mutate(trimmed, {
      onSuccess: () => {
        setCommentText('');
        setCommentsPage(1);
      },
    });
  };

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 text-sm text-ink-gray-5 hover:text-ink-gray-8"
        >
          <ArrowLeft strokeWidth={1.5} className="size-4" />
          Back to Tasks
        </Link>

        {canManage ? (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="md"
              onClick={() => setIsEditOpen(true)}
              leftIcon={<Pencil strokeWidth={1.5} className="size-4" />}
            >
              Edit Task
            </Button>
            <Button
              variant="outline"
              theme="red"
              size="md"
              onClick={() => setIsDeleteOpen(true)}
              leftIcon={<Trash2 strokeWidth={1.5} className="size-4" />}
            >
              Delete
            </Button>
          </div>
        ) : null}
      </div>

      {/* Task Metadata Card */}
      <Card>
        <CardHeader bordered>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-3xl font-extrabold text-ink-gray-8">
                  {task.title}
                </h1>
                <Badge theme={statusMeta.theme} size="lg">
                  {statusMeta.label}
                </Badge>
                <Badge theme={priorityMeta.theme} size="lg">
                  {priorityMeta.label}
                </Badge>
                {overdue ? (
                  <Badge theme="red" variant="solid" size="md">
                    Overdue
                  </Badge>
                ) : null}
              </div>
              <CardDescription>
                {task.description || 'No description provided for this task.'}
              </CardDescription>
            </div>

            <div className="w-44">
              <FormField
                label={ownWorkOnly ? 'Update status' : 'Status'}
                htmlFor="detail-task-status"
              >
                <Select
                  id="detail-task-status"
                  value={task.status}
                  options={STATUS_OPTIONS}
                  onChange={(e) =>
                    updateStatusMutation.mutate({
                      taskId: task.id,
                      status: e.target.value as TaskStatus,
                    })
                  }
                />
              </FormField>
            </div>
          </div>
        </CardHeader>

        <CardContent className="grid grid-cols-1 gap-4 text-sm text-ink-gray-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center gap-1 text-xs text-ink-gray-4">
              <FolderKanban strokeWidth={1.5} className="size-3.5" />
              Project
            </span>
            <Link
              to={`/projects/${task.projectId}`}
              className="font-medium text-ink-blue-2 hover:underline"
            >
              {task.projectTitle ?? projectQuery.data?.title ?? 'Open Project'}
            </Link>
          </div>

          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center gap-1 text-xs text-ink-gray-4">
              <User strokeWidth={1.5} className="size-3.5" />
              Assignee
            </span>
            <span className="font-medium text-ink-gray-8">
              {task.assignee
                ? `${task.assignee.name} (${task.assignee.email})`
                : 'Unassigned'}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center gap-1 text-xs text-ink-gray-4">
              <Calendar strokeWidth={1.5} className="size-3.5" />
              Deadline
            </span>
            <span
              className={`font-numeric font-medium ${
                overdue ? 'text-ink-red-2' : 'text-ink-gray-8'
              }`}
            >
              {formatDate(task.deadline)}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-ink-gray-4">Last Updated</span>
            <span className="font-numeric text-ink-gray-7">
              {formatDateTime(task.updatedAt)}
            </span>
          </div>
        </CardContent>
      </Card>

      {canManage || (task.subtasks?.length ?? 0) > 0 ? (
        <Card>
          <CardContent>
            <TaskSubtaskSection parent={task} canManage={canManage} />
          </CardContent>
        </Card>
      ) : null}

      {canManage ? (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        {/* Comments Column */}
        <Card className="lg:col-span-3">
          <CardHeader bordered>
            <div className="flex items-center gap-2">
              <MessageSquare
                strokeWidth={1.5}
                className="size-4 text-ink-gray-5"
              />
              <CardTitle>Comments</CardTitle>
            </div>
            <CardDescription>
              Discuss updates, blockers, or decisions with project members.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-5">
            <form
              onSubmit={handleCommentSubmit}
              className="flex flex-col gap-3"
            >
              <FormField
                label="Add a comment"
                htmlFor="task-comment-input"
                error={commentError}
              >
                <Textarea
                  id="task-comment-input"
                  textareaSize="sm"
                  placeholder="Write a comment..."
                  value={commentText}
                  error={commentError}
                  onChange={(e) => {
                    setCommentText(e.target.value);
                    if (commentError) {
                      setCommentError(undefined);
                    }
                  }}
                />
              </FormField>
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="solid"
                  theme="blue"
                  size="md"
                  isLoading={createCommentMutation.isPending}
                  leftIcon={<Send strokeWidth={1.5} className="size-4" />}
                >
                  Post Comment
                </Button>
              </div>
            </form>

            {commentsQuery.isLoading ? (
              <TableSkeleton rows={3} />
            ) : commentsQuery.isError ? (
              <ErrorState
                title="Unable to load comments"
                message={normalizeApiError(commentsQuery.error).message}
                onRetry={() => void commentsQuery.refetch()}
              />
            ) : !commentsQuery.data || commentsQuery.data.items.length === 0 ? (
              <EmptyState
                title="No comments yet"
                description="Start the conversation by posting the first comment above."
                className="min-h-40"
              />
            ) : (
              <>
                <div className="flex flex-col divide-y divide-outline-gray-1">
                  {commentsQuery.data.items.map((comment) => (
                    <div key={comment.id} className="flex gap-3 py-4 first:pt-0">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-blue-1 text-xs font-semibold text-ink-blue-3">
                        {(comment.author.name.trim()[0] ?? '?').toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-medium text-ink-gray-8">
                            {comment.author.name}
                          </span>
                          <span className="font-numeric text-xs text-ink-gray-4">
                            {formatDateTime(comment.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1.5 whitespace-pre-wrap text-p-base text-ink-gray-7">
                          {comment.content}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <Pagination
                  meta={commentsQuery.data.meta}
                  onPageChange={setCommentsPage}
                />
              </>
            )}
          </CardContent>
        </Card>

        {/* Status Change History & Activity Column */}
        <Card className="lg:col-span-2">
          <CardHeader bordered>
            <div className="flex items-center gap-2">
              <History strokeWidth={1.5} className="size-4 text-ink-gray-5" />
              <CardTitle>Status &amp; Activity History</CardTitle>
            </div>
            <CardDescription>
              Audit log of task creation, status transitions, and comments.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            {historyQuery.isLoading ? (
              <TableSkeleton rows={3} />
            ) : historyQuery.isError ? (
              <ErrorState
                title="Unable to load task history"
                message={normalizeApiError(historyQuery.error).message}
                onRetry={() => void historyQuery.refetch()}
              />
            ) : !historyQuery.data || historyQuery.data.items.length === 0 ? (
              <EmptyState
                title="No history recorded"
                description="Status updates and task events will be logged here automatically."
                className="min-h-40"
              />
            ) : (
              <>
                <div className="flex flex-col divide-y divide-outline-gray-1">
                  {historyQuery.data.items.map((item) => (
                    <div key={item.id} className="flex flex-col gap-1.5 py-3 first:pt-0">
                      <p className="text-p-sm text-ink-gray-7">
                        <strong className="font-medium text-ink-gray-8">
                          {item.actor.name}
                        </strong>{' '}
                        {item.message}
                      </p>
                      {item.fromStatus && item.toStatus ? (
                        <div className="flex items-center gap-1.5">
                          <Badge
                            theme={TASK_STATUS_META[item.fromStatus].theme}
                            size="sm"
                          >
                            {TASK_STATUS_META[item.fromStatus].label}
                          </Badge>
                          <span className="text-xs text-ink-gray-4">→</span>
                          <Badge
                            theme={TASK_STATUS_META[item.toStatus].theme}
                            size="sm"
                          >
                            {TASK_STATUS_META[item.toStatus].label}
                          </Badge>
                        </div>
                      ) : null}
                      <span className="font-numeric text-xs text-ink-gray-4">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>

                <Pagination
                  meta={historyQuery.data.meta}
                  onPageChange={setHistoryPage}
                />
              </>
            )}
          </CardContent>
        </Card>
      </div>
      ) : null}

      {canManage ? (
      <>
      <TaskFormModal
        open={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        initialData={task}
        projects={projectQuery.data ? [projectQuery.data] : []}
        lockedProjectId={task.projectId}
        projectMembers={projectQuery.data?.members}
        onSubmit={handleUpdateTask}
        isLoading={updateTaskMutation.isPending}
      />

      <ConfirmDialog
        open={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteTask}
        title="Delete task?"
        description={`Are you sure you want to delete "${task.title}"? Subtasks, comments, and status history will also be removed.`}
        confirmLabel="Delete Task"
        isLoading={deleteTaskMutation.isPending}
      />
      </>
      ) : null}
    </section>
  );
}

