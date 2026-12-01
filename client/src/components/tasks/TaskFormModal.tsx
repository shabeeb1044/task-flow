import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Button,
  Dialog,
  FormField,
  Input,
  Select,
  Textarea,
  type SelectOption,
} from '@/components/common';
import { SubtaskComposer } from '@/components/tasks/SubtaskComposer';
import {
  draftsToPayload,
  tasksToDirectDrafts,
  type TaskDraft,
} from '@/components/tasks/taskDraft';
import type {
  AuthUser,
  ProjectSummary,
  TaskDraftInput,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from '@/types/domain.types';
import { toDateInputValue } from '@/utils/format';

export interface TaskFormValues {
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  deadline: string | null;
  assignee: string | null;
  subtasks?: TaskDraftInput[];
}

export interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: TaskFormValues) => void;
  initialData?: TaskItem | null;
  projects: readonly ProjectSummary[];
  lockedProjectId?: string;
  projectMembers?: readonly AuthUser[];
  isLoading?: boolean;
}

const STATUS_OPTIONS: readonly SelectOption[] = [
  { label: 'Pending', value: 'pending' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Completed', value: 'completed' },
];

const PRIORITY_OPTIONS: readonly SelectOption[] = [
  { label: 'Low', value: 'low' },
  { label: 'Medium', value: 'medium' },
  { label: 'High', value: 'high' },
  { label: 'Urgent', value: 'urgent' },
];

function resolveTaskNestingDepth(task: TaskItem | null | undefined): number {
  if (!task) {
    return 0;
  }
  if (typeof task.nestingDepth === 'number' && task.nestingDepth > 0) {
    return task.nestingDepth;
  }
  return task.parentId ? 1 : 0;
}

export function TaskFormModal({
  open,
  onClose,
  onSubmit,
  initialData,
  projects,
  lockedProjectId,
  projectMembers,
  isLoading = false,
}: TaskFormModalProps) {
  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('pending');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [deadline, setDeadline] = useState('');
  const [assignee, setAssignee] = useState('');
  const [taskDrafts, setTaskDrafts] = useState<TaskDraft[]>([]);
  const [errors, setErrors] = useState<{ title?: string; projectId?: string }>(
    {},
  );
  const isEditing = Boolean(initialData);
  const nestingDepth = resolveTaskNestingDepth(initialData);

  useEffect(() => {
    if (!open) {
      return;
    }
    const defaultProjectId =
      initialData?.projectId ?? lockedProjectId ?? projects[0]?.id ?? '';
    setProjectId(defaultProjectId);
    setTitle(initialData?.title ?? '');
    setDescription(initialData?.description ?? '');
    setStatus(initialData?.status ?? 'pending');
    setPriority(initialData?.priority ?? 'medium');
    setDeadline(toDateInputValue(initialData?.deadline));
    setAssignee(initialData?.assignee?.id ?? '');
    setTaskDrafts(tasksToDirectDrafts(initialData?.subtasks ?? []));
    setErrors({});
  }, [open, initialData, lockedProjectId, projects]);

  const availableMembers = useMemo(() => {
    const selected = projects.find((p) => p.id === projectId);
    const merged = [
      ...(selected?.owner ? [selected.owner] : []),
      ...(projectMembers ?? selected?.members ?? []),
    ];
    const seen = new Set<string>();
    return merged.filter((member) => {
      if (seen.has(member.id)) {
        return false;
      }
      seen.add(member.id);
      return true;
    });
  }, [projectMembers, projects, projectId]);

  const projectOptions: SelectOption[] = useMemo(
    () => projects.map((p) => ({ label: p.title, value: p.id })),
    [projects],
  );

  const assigneeOptions: SelectOption[] = useMemo(
    () => [
      { label: 'Unassigned', value: '' },
      ...availableMembers.map((member) => ({
        label: `${member.name} (${member.email})`,
        value: member.id,
      })),
    ],
    [availableMembers],
  );

  const handleProjectChange = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    setAssignee('');
    if (errors.projectId) {
      setErrors((prev) => ({ ...prev, projectId: undefined }));
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: { title?: string; projectId?: string } = {};
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      nextErrors.title = 'Task title must be at least 2 characters';
    }
    if (!projectId) {
      nextErrors.projectId = 'Please select a project';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const nestingDepth = resolveTaskNestingDepth(initialData);
    const canEditSubtasks = nestingDepth < 2;
    const canSyncSubtasks =
      canEditSubtasks && (!isEditing || initialData?.subtasks !== undefined);
    const subtasks = canSyncSubtasks ? draftsToPayload(taskDrafts) : undefined;
    onSubmit({
      projectId,
      title: trimmedTitle,
      description: description.trim(),
      status,
      priority,
      deadline: deadline || null,
      assignee: assignee || null,
      ...(subtasks !== undefined ? { subtasks } : {}),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      preventClose={isLoading}
      size="lg"
      title={initialData ? 'Edit Task' : 'New Task'}
      description={
        initialData
          ? 'Update the task, assign teammates, and add or edit subtasks.'
          : 'Create a task and optionally assign it to a project team member.'
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="task-form"
            variant="solid"
            theme="blue"
            isLoading={isLoading}
          >
            {initialData ? 'Save Changes' : 'Create Task'}
          </Button>
        </>
      }
    >
      <form
        id="task-form"
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-4"
      >
        {!initialData && !lockedProjectId ? (
          <FormField
            label="Project"
            htmlFor="task-project"
            error={errors.projectId}
            required
          >
            <Select
              id="task-project"
              value={projectId}
              options={projectOptions}
              placeholder="Select a project"
              error={errors.projectId}
              onChange={(e) => handleProjectChange(e.target.value)}
            />
          </FormField>
        ) : null}

        <FormField
          label="Task title"
          htmlFor="task-title"
          error={errors.title}
          required
        >
          <Input
            id="task-title"
            placeholder="e.g. Implement JWT auth middleware"
            value={title}
            error={errors.title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) {
                setErrors((prev) => ({ ...prev, title: undefined }));
              }
            }}
          />
        </FormField>

        <FormField label="Description" htmlFor="task-description">
          <Textarea
            id="task-description"
            placeholder="Acceptance criteria, context, or links..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Status" htmlFor="task-status">
            <Select
              id="task-status"
              value={status}
              options={STATUS_OPTIONS}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
            />
          </FormField>

          <FormField label="Priority" htmlFor="task-priority">
            <Select
              id="task-priority"
              value={priority}
              options={PRIORITY_OPTIONS}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Assignee"
            htmlFor="task-assignee"
            description="Only project members can be assigned."
          >
            <Select
              id="task-assignee"
              value={assignee}
              options={assigneeOptions}
              onChange={(e) => setAssignee(e.target.value)}
            />
          </FormField>

          <FormField label="Deadline" htmlFor="task-deadline">
            <Input
              id="task-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </FormField>
        </div>

        {nestingDepth < 2 ? (
          <SubtaskComposer
            items={taskDrafts}
            onChange={setTaskDrafts}
            title="Subtasks"
            itemNoun="subtask"
            maxDepth={0}
            disabled={isLoading}
            assigneeOptions={assigneeOptions}
            description="Add one subtask at a time, or paste several lines with Add multiple. Assign a teammate on each row."
          />
        ) : null}
      </form>
    </Dialog>
  );
}

