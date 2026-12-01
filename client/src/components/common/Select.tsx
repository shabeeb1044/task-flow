import { forwardRef, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { InputSize, InputVariant } from './Input';

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  selectSize?: InputSize;
  variant?: InputVariant;
  options: readonly SelectOption[];
  placeholder?: string;
  error?: string;
}

const SIZE_CLASSES: Record<InputSize, string> = {
  sm: 'h-7 py-1.5 ps-2 pe-8 text-base rounded',
  md: 'h-8 py-1.5 ps-2.5 pe-8 text-base rounded',
  lg: 'h-10 py-[11px] ps-3 pe-9 text-lg rounded-md',
};

const VARIANT_CLASSES: Record<InputVariant, string> = {
  subtle:
    'border border-transparent bg-surface-gray-2 hover:bg-surface-gray-3',
  outline:
    'border border-outline-gray-2 bg-surface-white hover:border-outline-gray-3',
};

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select(
    {
      selectSize = 'md',
      variant = 'subtle',
      options,
      placeholder,
      error,
      className,
      ...rest
    },
    ref,
  ) {
    return (
      <div className="relative w-full">
        <select
          ref={ref}
          aria-invalid={Boolean(error) || rest['aria-invalid']}
          className={cn(
            'w-full cursor-pointer appearance-none text-ink-gray-8 transition-colors duration-150 outline-none',
            'focus-visible:bg-surface-white focus-visible:border-outline-gray-4 focus-visible:shadow-focus-gray',
            'disabled:bg-surface-gray-1 disabled:text-ink-gray-4 disabled:cursor-not-allowed',
            'aria-invalid:shadow-focus-red aria-invalid:border-outline-red-3 aria-invalid:bg-surface-red-1',
            SIZE_CLASSES[selectSize],
            VARIANT_CLASSES[variant],
            className,
          )}
          {...rest}
        >
          {placeholder ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          strokeWidth={1.5}
          className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-ink-gray-5"
        />
      </div>
    );
  },
);

