import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Calendar, Check, ListPlus, ListTree, Plus, User, X } from 'lucide-react';
import { Button, Textarea, type SelectOption } from '@/components/common';
import { cn } from '@/utils/cn';
import {
  addChildDraft,
  countDrafts,
  createEmptyDraft,
  draftsFromTitles,
  insertSiblingAfter,
  parseTaskLines,
  removeDraft,
  updateDraft,
  type TaskDraft,
} from './taskDraft';

export interface SubtaskComposerProps {
  items: TaskDraft[];
  onChange: (items: TaskDraft[]) => void;
  title?: string;
  description?: string;
  itemNoun?: 'task' | 'subtask';
  maxDepth?: 0 | 1;
  disabled?: boolean;
  assigneeOptions?: readonly SelectOption[];
}

function assigneeInitials(label: string): string {
  const name = label.split('(')[0]?.trim() ?? '';
  const parts = name.split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '?';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

function formatCompactDate(value: string): string {
  if (!value) {
    return '';
  }
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

const INDENT_CLASS: Record<number, string> = {
  0: '',
  1: 'ps-6',
};

function DraftRow({
  draft,
  depth,
  maxDepth,
  itemNoun,
  disabled,
  assigneeOptions,
  onPatch,
  onRemove,
  onAddSibling,
  onAddChild,
  registerTitleRef,
}: {
  draft: TaskDraft;
  depth: number;
  maxDepth: 0 | 1;
  itemNoun: 'task' | 'subtask';
  disabled: boolean;
  assigneeOptions: readonly SelectOption[];
  onPatch: (
    key: string,
    patch: Partial<Pick<TaskDraft, 'title' | 'deadline' | 'completed' | 'assignee'>>,
  ) => void;
  onRemove: (key: string) => void;
  onAddSibling: (key: string) => void;
  onAddChild: (key: string) => void;
  registerTitleRef: (key: string, node: HTMLInputElement | null) => void;
}) {
  const canNest = depth < maxDepth;
  const rowNoun = depth === 0 ? itemNoun : 'subtask';

  const handleTitleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      if (draft.title.trim().length >= 2) {
        onAddSibling(draft.key);
      }
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (draft.title.trim().length === 0) {
        onRemove(draft.key);
      }
    }
  };

  return (
    <div className={cn('flex flex-col', INDENT_CLASS[depth] ?? 'ps-6')}>
      <div className="group flex h-10 items-center gap-1.5 rounded border-b border-outline-gray-1 px-1.5 transition-colors duration-150 hover:bg-surface-gray-1">
        {depth > 0 ? (
          <span
            className="ms-1 h-5 w-2.5 shrink-0 rounded-bl border-s border-b border-outline-gray-2"
            aria-hidden="true"
          />
        ) : null}

        <button
          type="button"
          role="checkbox"
          aria-checked={draft.completed}
          aria-label={draft.completed ? 'Mark as pending' : 'Mark as completed'}
          disabled={disabled}
          onClick={() => onPatch(draft.key, { completed: !draft.completed })}
          className={cn(
            'flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors duration-150',
            draft.completed
              ? 'border-outline-green-3 bg-surface-green-5 text-white'
              : 'border-outline-gray-3 bg-surface-white hover:border-outline-gray-4',
          )}
        >
          {draft.completed ? <Check strokeWidth={1.5} className="size-2.5" /> : null}
        </button>

        <input
          ref={(node) => registerTitleRef(draft.key, node)}
          type="text"
          value={draft.title}
          disabled={disabled}
          maxLength={160}
          placeholder={depth === 0 ? `${itemNoun[0]?.toUpperCase() ?? 'T'}${itemNoun.slice(1)} name` : 'Subtask name'}
          onKeyDown={handleTitleKeyDown}
          onChange={(event) => onPatch(draft.key, { title: event.target.value })}
          className={cn(
            'h-8 min-w-0 flex-1 bg-transparent px-1.5 text-base text-ink-gray-8 outline-none placeholder:text-ink-gray-4',
            draft.completed ? 'text-ink-gray-5 line-through' : '',
          )}
        />

        {assigneeOptions.length > 0 ? (
          <label
            className={cn(
              'relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150',
              draft.assignee
                ? 'bg-surface-blue-1 text-ink-blue-3'
                : 'text-ink-gray-4 hover:bg-surface-gray-2',
            )}
            title={
              assigneeOptions.find((option) => option.value === draft.assignee)
                ?.label ?? 'Unassigned'
            }
          >
            {draft.assignee ? (
              <span className="text-2xs font-semibold">
                {assigneeInitials(
                  assigneeOptions.find((option) => option.value === draft.assignee)
                    ?.label ?? '?',
                )}
              </span>
            ) : (
              <User strokeWidth={1.5} className="size-3.5" />
            )}
            <select
              value={draft.assignee}
              disabled={disabled}
              aria-label={`Assignee for ${draft.title || rowNoun}`}
              onChange={(event) =>
                onPatch(draft.key, { assignee: event.target.value })
              }
              className="absolute inset-0 cursor-pointer opacity-0"
            >
              {assigneeOptions.map((option) => (
                <option key={option.value || 'unassigned'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label
          className={cn(
            'relative inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded px-1.5 text-xs transition-colors duration-150',
            draft.deadline
              ? 'text-ink-gray-7'
              : 'text-ink-gray-4 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100',
          )}
        >
          <Calendar strokeWidth={1.5} className="size-3.5" />
          {draft.deadline ? (
            <span className="font-numeric">{formatCompactDate(draft.deadline)}</span>
          ) : (
            <span className="sr-only">Set due date</span>
          )}
          <input
            type="date"
            value={draft.deadline}
            disabled={disabled}
            onChange={(event) => onPatch(draft.key, { deadline: event.target.value })}
            className="absolute inset-0 cursor-pointer opacity-0"
            aria-label={`Due date for ${draft.title || rowNoun}`}
          />
        </label>

        {canNest ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            iconOnly
            disabled={disabled}
            aria-label={`Add nested ${rowNoun === 'task' ? 'subtask' : rowNoun}`}
            className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
            onClick={() => onAddChild(draft.key)}
          >
            <Plus strokeWidth={1.5} className="size-4" />
          </Button>
        ) : null}

        <Button
          type="button"
          variant="ghost"
          theme="red"
          size="sm"
          iconOnly
          disabled={disabled}
          aria-label={`Remove ${itemNoun}`}
          className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
          onClick={() => onRemove(draft.key)}
        >
          <X strokeWidth={1.5} className="size-4" />
        </Button>
      </div>

      {draft.children.map((child) => (
        <DraftRow
          key={child.key}
          draft={child}
          depth={depth + 1}
          maxDepth={maxDepth}
          itemNoun={itemNoun}
          disabled={disabled}
          assigneeOptions={assigneeOptions}
          onPatch={onPatch}
          onRemove={onRemove}
          onAddSibling={onAddSibling}
          onAddChild={onAddChild}
          registerTitleRef={registerTitleRef}
        />
      ))}
    </div>
  );
}

export function SubtaskComposer({
  items,
  onChange,
  title,
  description,
  itemNoun = 'subtask',
  maxDepth = 0,
  disabled = false,
  assigneeOptions = [],
}: SubtaskComposerProps) {
  const [isAddingMultiple, setIsAddingMultiple] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const titleRefs = useRef<Map<string, HTMLInputElement>>(new Map());

  const heading = title ?? (itemNoun === 'task' ? 'Tasks' : 'Subtasks');
  const counts = countDrafts(items);
  const nounPlural = `${itemNoun}s`;

  useEffect(() => {
    if (!focusKey) {
      return;
    }
    titleRefs.current.get(focusKey)?.focus();
    setFocusKey(null);
  }, [focusKey, items]);

  const registerTitleRef = (key: string, node: HTMLInputElement | null) => {
    if (node) {
      titleRefs.current.set(key, node);
    } else {
      titleRefs.current.delete(key);
    }
  };

  const focusLastEmptyRoot = (): boolean => {
    const last = items[items.length - 1];
    if (last && last.title.trim().length === 0) {
      setFocusKey(last.key);
      return true;
    }
    return false;
  };

  const handleAddOne = () => {
    setIsAddingMultiple(false);
    if (focusLastEmptyRoot()) {
      return;
    }
    const next = createEmptyDraft();
    onChange([...items, next]);
    setFocusKey(next.key);
  };

  const handleAddSibling = (key: string) => {
    const sibling = createEmptyDraft();
    onChange(insertSiblingAfter(items, key, sibling));
    setFocusKey(sibling.key);
  };

  const handleAddChild = (key: string) => {
    const child = createEmptyDraft();
    onChange(addChildDraft(items, key, child));
    setFocusKey(child.key);
  };

  const handlePatch = (
    key: string,
    patch: Partial<Pick<TaskDraft, 'title' | 'deadline' | 'completed' | 'assignee'>>,
  ) => {
    onChange(
      updateDraft(items, key, (draft) => ({
        ...draft,
        ...patch,
      })),
    );
  };

  const handleRemove = (key: string) => {
    onChange(removeDraft(items, key));
  };

  const handleAddMultiple = () => {
    const titles = parseTaskLines(bulkText);
    if (titles.length === 0) {
      return;
    }
    onChange([...items.filter((item) => item.title.trim().length >= 2), ...draftsFromTitles(titles)]);
    setBulkText('');
    setIsAddingMultiple(false);
  };

  return (
    <section className="flex flex-col gap-2 border-t border-outline-gray-1 pt-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ListTree strokeWidth={1.5} className="size-4 text-ink-gray-5" />
          <h3 className="text-sm font-medium text-ink-gray-8">{heading}</h3>
        </div>
        {counts.total > 0 ? (
          <span className="font-numeric text-xs font-medium text-ink-gray-5">
            {counts.completed}/{counts.total}
          </span>
        ) : null}
      </div>

      {description ? (
        <p className="text-p-xs text-ink-gray-5">{description}</p>
      ) : null}

      {items.length > 0 ? (
        <div className="overflow-hidden rounded-lg border border-outline-gray-2 bg-surface-white">
          {items.map((draft) => (
            <DraftRow
              key={draft.key}
              draft={draft}
              depth={0}
              maxDepth={maxDepth}
              itemNoun={itemNoun}
              disabled={disabled}
              assigneeOptions={assigneeOptions}
              onPatch={handlePatch}
              onRemove={handleRemove}
              onAddSibling={handleAddSibling}
              onAddChild={handleAddChild}
              registerTitleRef={registerTitleRef}
            />
          ))}
        </div>
      ) : null}

      {isAddingMultiple ? (
        <div className="flex flex-col gap-3 rounded-lg border border-outline-gray-2 bg-surface-gray-1 p-3">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-ink-gray-8">
              Add multiple {nounPlural}
            </p>
            <p className="text-p-xs text-ink-gray-5">
              One {itemNoun} per line. Press Add to insert them all at once.
            </p>
          </div>
          <Textarea
            textareaSize="sm"
            placeholder={`Design homepage\nWrite API docs\nQA pass`}
            value={bulkText}
            disabled={disabled}
            onChange={(event) => setBulkText(event.target.value)}
          />
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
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
              disabled={disabled || parseTaskLines(bulkText).length === 0}
              onClick={handleAddMultiple}
            >
              Add {nounPlural}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={handleAddOne}
            leftIcon={<Plus strokeWidth={1.5} className="size-4" />}
          >
            Add {itemNoun}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => setIsAddingMultiple(true)}
            leftIcon={<ListPlus strokeWidth={1.5} className="size-4" />}
          >
            Add multiple
          </Button>
        </div>
      )}
    </section>
  );
}
