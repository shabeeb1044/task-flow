import { ListTree } from 'lucide-react';

export function SubtaskCountBadge({
  completed = 0,
  total = 0,
}: {
  completed?: number;
  total?: number;
}) {
  if (!total || total < 1) {
    return null;
  }

  return (
    <span className="inline-flex h-5 items-center gap-1 rounded-full bg-surface-gray-2 px-1.5 font-numeric text-xs text-ink-gray-6">
      <ListTree strokeWidth={1.5} className="size-3" />
      {completed}/{total}
    </span>
  );
}
