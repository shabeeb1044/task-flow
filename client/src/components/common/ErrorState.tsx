import { AlertTriangle, RotateCcw } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load this section right now. Please try again.',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex min-h-64 w-full flex-col items-center justify-center gap-3 rounded-lg border border-outline-red-3/40 bg-surface-red-1 p-6 text-center',
        className,
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-lg bg-surface-white text-ink-red-2 shadow-elevation-sm">
        <AlertTriangle strokeWidth={1.5} className="size-6" />
      </div>
      <div className="flex max-w-md flex-col gap-1">
        <h3 className="text-lg font-medium text-ink-gray-8">{title}</h3>
        <p className="text-p-base text-ink-gray-6">{message}</p>
      </div>
      {onRetry ? (
        <Button
          variant="outline"
          theme="gray"
          size="md"
          onClick={onRetry}
          leftIcon={<RotateCcw strokeWidth={1.5} className="size-4" />}
        >
          Try again
        </Button>
      ) : null}
    </div>
  );
}

