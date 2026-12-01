import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface TabItem<T extends string = string> {
  value: T;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export type TabsVariant = 'underline' | 'subtle';
export type TabsSize = 'sm' | 'md';

export interface TabsProps<T extends string = string> {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: TabsVariant;
  size?: TabsSize;
  className?: string;
}

export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  variant = 'underline',
  size = 'md',
  className,
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex items-center',
        variant === 'underline'
          ? 'gap-6 border-b border-outline-gray-1'
          : size === 'sm'
            ? 'gap-1 rounded bg-surface-gray-2 p-px'
            : 'gap-1.5 rounded-md bg-surface-gray-2 p-px',
        className,
      )}
    >
      {items.map((item) => {
        const isActive = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            data-state={isActive ? 'active' : 'inactive'}
            disabled={item.disabled}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex cursor-pointer items-center justify-center gap-2 font-medium whitespace-nowrap transition-all duration-300 ease-in-out outline-none focus-visible:shadow-focus-gray disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4.5',
              variant === 'underline'
                ? cn(
                    '-mb-px border-b-2 px-0 text-base',
                    size === 'sm' ? 'py-1.5' : 'py-[7px]',
                    isActive
                      ? 'border-ink-gray-8 text-ink-gray-8'
                      : 'border-transparent text-ink-gray-5 hover:text-ink-gray-8',
                  )
                : cn(
                    size === 'sm'
                      ? 'rounded py-[5px] px-2 text-sm'
                      : 'h-7.5 rounded-md py-1.5 px-2.5 text-base',
                    isActive
                      ? 'bg-surface-selected text-ink-gray-8 shadow-elevation-sm'
                      : 'text-ink-gray-5 hover:text-ink-gray-8',
                  ),
            )}
          >
            {item.icon}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

