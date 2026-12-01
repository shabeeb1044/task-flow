import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex min-h-64 w-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-outline-gray-2 bg-surface-gray-1/60 p-6 text-center',
        className,
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-lg bg-surface-cards text-ink-gray-5 shadow-elevation-sm [&>svg]:size-7.5">
        {icon ?? <Inbox strokeWidth={1.5} className="size-7.5" />}
      </div>
      <div className="flex max-w-md flex-col gap-1">
        <h3 className="text-lg font-medium text-ink-gray-7">{title}</h3>
        {description ? (
          <p className="text-p-base text-ink-gray-6">{description}</p>
        ) : null}
      </div>
      {action ? (
        <div className="mt-1 flex items-center gap-2">{action}</div>
      ) : null}
    </div>
  );
}

