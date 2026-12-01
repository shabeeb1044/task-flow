import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Check, ListPlus, ListTree, Plus, Trash2 } from 'lucide-react';
import { Button, Textarea } from '@/components/common';
import { cn } from '@/utils/cn';
import { formatDate, isTaskOverdue } from '@/utils/format';
import { parseTaskLines } from './taskDraft';
import type { CreateTaskInput } from '@/api/task.api';
import type { TaskItem, TaskStatus } from '@/types/domain.types';
import {
  useCreateManyTasksMutation,
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useUpdateTaskStatusMutation,
} from '@/hooks/useTasks';

const MAX_NESTING_DEPTH = 2;

export interface TaskSubtaskSectionProps {
  parent: TaskItem;
  canManage: boolean;
}

function StatusCheckbox({
  task,
  disabled,
  onToggle,
}: {
  task: TaskItem;
  disabled: boolean;
  onToggle: (task: TaskItem) => void;
}) {
  const completed = task.status === 'completed';

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={completed}
      aria-label={completed ? `Mark ${task.title} as pending` : `Complete ${task.title}`}
      disabled={disabled}
      onClick={() => onToggle(task)}
      className={cn(
        'flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors duration-150',
        completed
          ? 'border-outline-green-3 bg-surface-green-5 text-white'
          : 'border-outline-gray-3 bg-surface-white hover:border-outline-gray-4',
      )}
    >
      {completed ? <Check strokeWidth={1.5} className="size-2.5" /> : null}
    </button>
  );
}

function LiveSubtaskRow({
  task,
  depth,
  canManage,
  parentDepth,
  onToggle,
  onDelete,
  onAddNested,
}: {
  task: TaskItem;
  depth: number;
  canManage: boolean;
  parentDepth: number;
  onToggle: (task: TaskItem) => void;
  onDelete: (task: TaskItem) => void;
  onAddNested: (task: TaskItem) => void;
}) {
  const completed = task.status === 'completed';
  const overdue = isTaskOverdue(task.deadline, task.status);
  const childDepth = parentDepth + depth + 1;
  const canNest = canManage && childDepth < MAX_NESTING_DEPTH;
  const children = task.subtasks ?? [];

  return (
    <div className={cn('flex flex-col', depth > 0 ? 'ps-6' : '')}>
      <div className="group flex h-10 items-center gap-1.5 rounded border-b border-outline-gray-1 px-1.5 transition-colors duration-150 hover:bg-surface-gray-1">
        {depth > 0 ? (
          <span
            className="ms-1 h-5 w-2.5 shrink-0 rounded-bl border-s border-b border-outline-gray-2"
            aria-hidden="true"
          />
        ) : null}

        <StatusCheckbox task={task} disabled={false} onToggle={onToggle} />

        <Link
          to={`/tasks/${task.id}`}
          className={cn(
            'min-w-0 flex-1 truncate px-1.5 text-base hover:text-ink-blue-2',
            completed ? 'text-ink-gray-5 line-through' : 'text-ink-gray-8',
          )}
        >
          {task.title}
        </Link>

        {task.deadline ? (
          <span
            className={cn(
              'inline-flex items-center gap-1 font-numeric text-xs',
              overdue ? 'text-ink-red-2' : 'text-ink-gray-5',
            )}
          >
            <Calendar strokeWidth={1.5} className="size-3.5" />
            {formatDate(task.deadline)}
          </span>
        ) : null}

        {canNest ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            iconOnly
            aria-label={`Add nested subtask to ${task.title}`}
            className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
            onClick={() => onAddNested(task)}
          >
            <Plus strokeWidth={1.5} className="size-4" />
          </Button>
        ) : null}

        {canManage ? (
          <Button
            type="button"
            variant="ghost"
            theme="red"
            size="sm"
            iconOnly
            aria-label={`Delete ${task.title}`}
            className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
            onClick={() => onDelete(task)}
          >
            <Trash2 strokeWidth={1.5} className="size-4" />
          </Button>
        ) : null}
      </div>

      {children.map((child) => (
        <LiveSubtaskRow
          key={child.id}
          task={child}
          depth={depth + 1}
          canManage={canManage}
          parentDepth={parentDepth}
          onToggle={onToggle}
          onDelete={onDelete}
          onAddNested={onAddNested}
        />
      ))}
    </div>
  );
}

export function TaskSubtaskSection({ parent, canManage }: TaskSubtaskSectionProps) {
  const parentDepth = parent.nestingDepth ?? (parent.parentId ? 1 : 0);
  const canCreate = canManage && parentDepth < MAX_NESTING_DEPTH;
  const subtasks = parent.subtasks ?? [];
  const total = parent.subtaskCount ?? subtasks.length;
  const completed =
    parent.completedSubtaskCount ??
    subtasks.filter((item) => item.status === 'completed').length;

  const [isAdding, setIsAdding] = useState(false);
  const [isAddingMultiple, setIsAddingMultiple] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftParentId, setDraftParentId] = useState(parent.id);
  const [bulkText, setBulkText] = useState('');
  const titleInputRef = useRef<HTMLInputElement>(null);

  const createMutation = useCreateTaskMutation();
  const createManyMutation = useCreateManyTasksMutation();
  const statusMutation = useUpdateTaskStatusMutation();
  const deleteMutation = useDeleteTaskMutation();

  useEffect(() => {
    if (isAdding) {
      titleInputRef.current?.focus();
    }
  }, [isAdding, draftParentId]);

  const handleToggle = (task: TaskItem) => {
    const nextStatus: TaskStatus =
      task.status === 'completed' ? 'pending' : 'completed';
    statusMutation.mutate({ taskId: task.id, status: nextStatus });
  };

  const submitDraft = () => {
    const title = draftTitle.trim();
    if (title.length < 2) {
      return;
    }
    createMutation.mutate(
      {
        projectId: parent.projectId,
        parentId: draftParentId,
        title,
      },
      {
        onSuccess: () => {
          setDraftTitle('');
          setDraftParentId(parent.id);
          setIsAdding(true);
        },
      },
    );
  };

  const handleDraftKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      submitDraft();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setIsAdding(false);
      setDraftTitle('');
      setDraftParentId(parent.id);
    }
  };

  const handleAddMultiple = () => {
    const titles = parseTaskLines(bulkText);
    if (titles.length === 0) {
      return;
    }
    const inputs: CreateTaskInput[] = titles.map((title) => ({
      projectId: parent.projectId,
      parentId: parent.id,
      title,
    }));
    createManyMutation.mutate(inputs, {
      onSuccess: () => {
        setBulkText('');
        setIsAddingMultiple(false);
      },
    });
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ListTree strokeWidth={1.5} className="size-4 text-ink-gray-5" />
          <h3 className="text-lg font-semibold text-ink-gray-8">Subtasks</h3>
        </div>
        {total > 0 ? (
          <span className="font-numeric text-sm font-medium text-ink-gray-5">
            {completed}/{total}
          </span>
        ) : null}
      </div>

      {subtasks.length > 0 ? (
        <div className="overflow-hidden rounded-lg border border-outline-gray-2 bg-surface-white">
          {subtasks.map((task) => (
            <LiveSubtaskRow
              key={task.id}
              task={task}
              depth={0}
              canManage={canManage}
              parentDepth={parentDepth}
              onToggle={handleToggle}
              onDelete={(item) => deleteMutation.mutate(item.id)}
              onAddNested={(item) => {
                setIsAddingMultiple(false);
                setDraftParentId(item.id);
                setDraftTitle('');
                setIsAdding(true);
              }}
            />
          ))}
        </div>
      ) : (
        <p className="text-p-xs text-ink-gray-5">
          Break this task into smaller steps. Add one subtask or paste several at once.
        </p>
      )}

      {canCreate && isAdding ? (
        <div className="flex h-10 items-center gap-1.5 rounded-lg border border-outline-gray-2 bg-surface-white px-2">
          <span className="flex size-4 shrink-0 rounded-[4px] border border-outline-gray-3" />
          <input
            ref={titleInputRef}
            type="text"
            value={draftTitle}
            maxLength={160}
            placeholder={
              draftParentId === parent.id ? 'Subtask name' : 'Nested subtask name'
            }
            onKeyDown={handleDraftKeyDown}
            onChange={(event) => setDraftTitle(event.target.value)}
            className="h-8 min-w-0 flex-1 bg-transparent px-1.5 text-base text-ink-gray-8 outline-none placeholder:text-ink-gray-4"
          />
          <Button
            type="button"
            variant="solid"
            theme="blue"
            size="sm"
            isLoading={createMutation.isPending}
            disabled={draftTitle.trim().length < 2}
            onClick={submitDraft}
          >
            Add
          </Button>
        </div>
      ) : null}

      {canCreate && isAddingMultiple ? (
        <div className="flex flex-col gap-3 rounded-lg border border-outline-gray-2 bg-surface-gray-1 p-3">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-ink-gray-8">Add multiple subtasks</p>
            <p className="text-p-xs text-ink-gray-5">
              One subtask per line. Each line becomes its own subtask.
            </p>
          </div>
          <Textarea
            textareaSize="sm"
            placeholder={'Design homepage\nWrite API docs\nQA pass'}
            value={bulkText}
            onChange={(event) => setBulkText(event.target.value)}
          />
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setIsAddingMultiple(false);
                setBulkText('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="solid"
              theme="blue"
              size="sm"
              isLoading={createManyMutation.isPending}
              disabled={parseTaskLines(bulkText).length === 0}
              onClick={handleAddMultiple}
            >
              Add subtasks
            </Button>
          </div>
        </div>
      ) : null}

      {canCreate && !isAddingMultiple ? (
        <div className="flex flex-wrap items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setDraftParentId(parent.id);
              setIsAdding(true);
            }}
            leftIcon={<Plus strokeWidth={1.5} className="size-4" />}
          >
            Add subtask
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setIsAdding(false);
              setIsAddingMultiple(true);
            }}
            leftIcon={<ListPlus strokeWidth={1.5} className="size-4" />}
          >
            Add multiple
          </Button>
        </div>
      ) : null}
    </section>
  );
}
