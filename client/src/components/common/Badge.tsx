import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export type BadgeTheme = 'gray' | 'blue' | 'green' | 'amber' | 'red' | 'violet';
export type BadgeVariant = 'subtle' | 'solid' | 'outline';
export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  theme?: BadgeTheme;
  variant?: BadgeVariant;
  size?: BadgeSize;
}

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: 'h-4 px-1.5 py-0 text-xs [&>svg]:size-2.5',
  md: 'h-5 px-1.5 py-0 text-xs [&>svg]:size-3',
  lg: 'h-6 px-2 py-0 text-sm [&>svg]:size-3',
};

const VARIANT_THEME_CLASSES: Record<BadgeVariant, Record<BadgeTheme, string>> = {
  subtle: {
    gray: 'bg-surface-gray-2 text-ink-gray-7',
    blue: 'bg-surface-blue-1 text-ink-blue-3',
    green: 'bg-surface-green-1 text-ink-green-3',
    amber: 'bg-surface-amber-1 text-ink-amber-3',
    red: 'bg-surface-red-1 text-ink-red-3',
    violet: 'bg-surface-violet-1 text-ink-violet-3',
  },
  solid: {
    gray: 'bg-surface-gray-7 text-ink-white',
    blue: 'bg-surface-blue-5 text-white',
    green: 'bg-surface-green-5 text-white',
    amber: 'bg-surface-amber-5 text-white',
    red: 'bg-surface-red-5 text-white',
    violet: 'bg-surface-violet-5 text-white',
  },
  outline: {
    gray: 'border border-outline-gray-2 bg-surface-white text-ink-gray-7',
    blue: 'border border-outline-blue-3 bg-surface-white text-ink-blue-2',
    green: 'border border-outline-green-3 bg-surface-white text-ink-green-2',
    amber: 'border border-outline-amber-3 bg-surface-white text-ink-amber-2',
    red: 'border border-outline-red-3 bg-surface-white text-ink-red-2',
    violet: 'border border-outline-violet-3 bg-surface-white text-ink-violet-2',
  },
};

export function Badge({
  theme = 'gray',
  variant = 'subtle',
  size = 'md',
  className,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full font-medium whitespace-nowrap transition-colors duration-150',
        SIZE_CLASSES[size],
        VARIANT_THEME_CLASSES[variant][theme],
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}

