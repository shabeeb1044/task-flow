import type { TaskDraftInput, TaskItem } from '@/types/domain.types';
import { toDateInputValue } from '@/utils/format';

export interface TaskDraft {
  key: string;
  existingId?: string;
  title: string;
  deadline: string;
  completed: boolean;
  assignee: string;
  children: TaskDraft[];
}

export function createEmptyDraft(): TaskDraft {
  return {
    key: crypto.randomUUID(),
    title: '',
    deadline: '',
    completed: false,
    assignee: '',
    children: [],
  };
}

export function tasksToDrafts(tasks: readonly TaskItem[]): TaskDraft[] {
  return tasks.map((task) => ({
    key: task.id,
    existingId: task.id,
    title: task.title,
    deadline: toDateInputValue(task.deadline),
    completed: task.status === 'completed',
    assignee: task.assignee?.id ?? '',
    children: tasksToDrafts(task.subtasks ?? []),
  }));
}

export function tasksToDirectDrafts(tasks: readonly TaskItem[]): TaskDraft[] {
  return tasksToDrafts(tasks).map((draft) => ({
    ...draft,
    children: [],
  }));
}

export function draftsFromTitles(titles: readonly string[]): TaskDraft[] {
  return titles.map((title) => ({
    ...createEmptyDraft(),
    title,
  }));
}

export function parseTaskLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 2);
}

export function countDrafts(drafts: readonly TaskDraft[]): {
  total: number;
  completed: number;
} {
  return drafts.reduce(
    (acc, draft) => {
      const childCounts = countDrafts(draft.children);
      const isCounted = draft.title.trim().length >= 2 || draft.children.length > 0;
      return {
        total: acc.total + (isCounted ? 1 : 0) + childCounts.total,
        completed:
          acc.completed +
          (isCounted && draft.completed ? 1 : 0) +
          childCounts.completed,
      };
    },
    { total: 0, completed: 0 },
  );
}

export function draftsToPayload(drafts: readonly TaskDraft[]): TaskDraftInput[] {
  const payload: TaskDraftInput[] = [];

  for (const draft of drafts) {
    const title = draft.title.trim();
    if (title.length < 2) {
      continue;
    }
    const subtasks = draftsToPayload(draft.children);
    payload.push({
      ...(draft.existingId ? { id: draft.existingId } : {}),
      title,
      status: draft.completed ? 'completed' : 'pending',
      deadline: draft.deadline || null,
      assignee: draft.assignee || null,
      ...(subtasks.length > 0 ? { subtasks } : {}),
    });
  }

  return payload;
}

export function updateDraft(
  drafts: readonly TaskDraft[],
  key: string,
  updater: (draft: TaskDraft) => TaskDraft,
): TaskDraft[] {
  return drafts.map((draft) => {
    if (draft.key === key) {
      return updater(draft);
    }
    return {
      ...draft,
      children: updateDraft(draft.children, key, updater),
    };
  });
}

export function removeDraft(drafts: readonly TaskDraft[], key: string): TaskDraft[] {
  return drafts
    .filter((draft) => draft.key !== key)
    .map((draft) => ({
      ...draft,
      children: removeDraft(draft.children, key),
    }));
}

export function insertSiblingAfter(
  drafts: readonly TaskDraft[],
  key: string,
  sibling: TaskDraft,
): TaskDraft[] {
  const next: TaskDraft[] = [];
  for (const draft of drafts) {
    if (draft.key === key) {
      next.push(draft);
      next.push(sibling);
    } else {
      next.push({
        ...draft,
        children: insertSiblingAfter(draft.children, key, sibling),
      });
    }
  }
  return next;
}

export function addChildDraft(
  drafts: readonly TaskDraft[],
  parentKey: string,
  child: TaskDraft,
): TaskDraft[] {
  return drafts.map((draft) => {
    if (draft.key === parentKey) {
      return { ...draft, children: [...draft.children, child] };
    }
    return {
      ...draft,
      children: addChildDraft(draft.children, parentKey, child),
    };
  });
}

export function findDraft(
  drafts: readonly TaskDraft[],
  key: string,
): TaskDraft | undefined {
  for (const draft of drafts) {
    if (draft.key === key) {
      return draft;
    }
    const nested = findDraft(draft.children, key);
    if (nested) {
      return nested;
    }
  }
  return undefined;
}
