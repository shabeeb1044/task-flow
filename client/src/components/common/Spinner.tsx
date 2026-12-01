import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

export type SpinnerSize = 'sm' | 'md' | 'lg';

export interface SpinnerProps {
  size?: SpinnerSize;
  label?: string;
  className?: string;
}

const SIZE_CLASSES: Record<SpinnerSize, string> = {
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-6',
};

export function Spinner({ size = 'md', label, className }: SpinnerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('inline-flex items-center gap-2 text-ink-gray-5', className)}
    >
      <Loader2
        strokeWidth={1.5}
        className={cn('animate-spin text-ink-gray-6', SIZE_CLASSES[size])}
      />
      {label ? <span className="text-sm">{label}</span> : null}
    </div>
  );
}

export function PageSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex min-h-64 w-full items-center justify-center p-6">
      <Spinner size="lg" label={label} />
    </div>
  );
}

