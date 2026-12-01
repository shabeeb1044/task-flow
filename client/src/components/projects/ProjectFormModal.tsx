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
import { draftsToPayload, type TaskDraft } from '@/components/tasks/taskDraft';
import { useUsersQuery } from '@/hooks/useAuth';
import { useAppSelector } from '@/hooks/useRedux';
import type {
  AuthUser,
  ProjectStatus,
  ProjectSummary,
  TaskDraftInput,
} from '@/types/domain.types';
import { toDateInputValue } from '@/utils/format';

export interface ProjectFormValues {
  title: string;
  description: string;
  status: ProjectStatus;
  dueDate: string | null;
  memberIds?: string[];
  tasks?: TaskDraftInput[];
}

function collectAssigneeIds(drafts: readonly TaskDraftInput[]): string[] {
  const ids = new Set<string>();
  const walk = (nodes: readonly TaskDraftInput[]) => {
    for (const node of nodes) {
      if (node.assignee) {
        ids.add(node.assignee);
      }
      if (node.subtasks && node.subtasks.length > 0) {
        walk(node.subtasks);
      }
    }
  };
  walk(drafts);
  return Array.from(ids);
}

export interface ProjectFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: ProjectFormValues) => void;
  initialData?: ProjectSummary | null;
  isLoading?: boolean;
}

const STATUS_OPTIONS: readonly SelectOption[] = [
  { label: 'Active', value: 'active' },
  { label: 'On Hold', value: 'on_hold' },
  { label: 'Completed', value: 'completed' },
  { label: 'Archived', value: 'archived' },
];

export function ProjectFormModal({
  open,
  onClose,
  onSubmit,
  initialData,
  isLoading = false,
}: ProjectFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('active');
  const [dueDate, setDueDate] = useState('');
  const [titleError, setTitleError] = useState<string | undefined>();
  const [taskDrafts, setTaskDrafts] = useState<TaskDraft[]>([]);
  const currentUser = useAppSelector((state) => state.auth.user);
  const isEditing = Boolean(initialData);
  const usersQuery = useUsersQuery('', 1, {
    enabled: open,
    role: 'staff',
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    // Hydrate only when the modal opens / switches project — not on every
    // React Query refetch of initialData (which would wipe in-progress edits).
    setTitle(initialData?.title ?? '');
    setDescription(initialData?.description ?? '');
    setStatus(initialData?.status ?? 'active');
    setDueDate(toDateInputValue(initialData?.dueDate));
    setTitleError(undefined);
    setTaskDrafts([]);
  }, [open, initialData?.id]);

  const assigneeOptions = useMemo(() => {
    const people: AuthUser[] = [];
    if (currentUser) {
      people.push(currentUser);
    }
    if (initialData) {
      people.push(initialData.owner, ...initialData.members);
    }
    people.push(...(usersQuery.data?.items ?? []));

    const seen = new Set<string>();
    const unique = people.filter((person) => {
      if (seen.has(person.id)) {
        return false;
      }
      seen.add(person.id);
      return true;
    });

    return [
      { label: 'Unassigned', value: '' },
      ...unique.map((person) => ({
        label: `${person.name} (${person.email})`,
        value: person.id,
      })),
    ];
  }, [currentUser, initialData, usersQuery.data?.items]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setTitleError('Project title must be at least 2 characters');
      return;
    }
    setTitleError(undefined);
    const tasks = draftsToPayload(taskDrafts);
    const memberIds = isEditing ? [] : collectAssigneeIds(tasks);
    onSubmit({
      title: trimmedTitle,
      description: description.trim(),
      status,
      dueDate: dueDate || null,
      ...(memberIds.length > 0 ? { memberIds } : {}),
      ...(tasks.length > 0 ? { tasks } : {}),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      preventClose={isLoading}
      size="lg"
      title={initialData ? 'Edit Project' : 'New Project'}
      description={
        initialData
          ? 'Update the project, then add tasks and assignees the same way as a new project.'
          : 'Create a project, add tasks, and assign teammates on each row.'
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="project-form"
            variant="solid"
            theme="blue"
            isLoading={isLoading}
          >
            {initialData ? 'Save Changes' : 'Create Project'}
          </Button>
        </>
      }
    >
      <form
        id="project-form"
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-4"
      >
        <FormField
          label="Project title"
          htmlFor="project-title"
          error={titleError}
          required
        >
          <Input
            id="project-title"
            placeholder="e.g. Website Redesign"
            value={title}
            error={titleError}
            onChange={(e) => {
              setTitle(e.target.value);
              if (titleError) {
                setTitleError(undefined);
              }
            }}
          />
        </FormField>

        <FormField label="Description" htmlFor="project-description">
          <Textarea
            id="project-description"
            placeholder="Outline goals, deliverables, or context..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Status" htmlFor="project-status">
            <Select
              id="project-status"
              value={status}
              options={STATUS_OPTIONS}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            />
          </FormField>

          <FormField label="Due date" htmlFor="project-due-date">
            <Input
              id="project-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </FormField>
        </div>

        <SubtaskComposer
          items={taskDrafts}
          onChange={setTaskDrafts}
          title="Tasks"
          itemNoun="task"
          maxDepth={1}
          disabled={isLoading}
          assigneeOptions={assigneeOptions}
          description={
            isEditing
              ? 'Add tasks to this project. Set an assignee, due date, and subtasks on each row. Tasks already in the project stay as they are.'
              : 'Add tasks now, then nest subtasks under each one. Set an assignee and due date on each row, or use Add multiple to paste a list.'
          }
        />
      </form>
    </Dialog>
  );
}

