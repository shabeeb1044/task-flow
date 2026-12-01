import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';
import type { InputSize, InputVariant } from './Input';

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  textareaSize?: InputSize;
  variant?: InputVariant;
  error?: string;
}

const SIZE_CLASSES: Record<InputSize, string> = {
  sm: 'min-h-15 py-1.5 px-2 text-base rounded',
  md: 'min-h-20.5 py-2.5 px-3 text-base rounded',
  lg: 'min-h-25.5 py-3 px-3.5 text-p-lg rounded-md',
};

const VARIANT_CLASSES: Record<InputVariant, string> = {
  subtle:
    'border border-transparent bg-surface-gray-2 hover:bg-surface-gray-3',
  outline:
    'border border-outline-gray-2 bg-surface-white hover:border-outline-gray-3',
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      textareaSize = 'md',
      variant = 'subtle',
      error,
      className,
      readOnly,
      ...rest
    },
    ref,
  ) {
    return (
      <textarea
        ref={ref}
        readOnly={readOnly}
        aria-invalid={Boolean(error) || rest['aria-invalid']}
        aria-readonly={readOnly || rest['aria-readonly']}
        className={cn(
          'w-full resize-y text-ink-gray-8 placeholder:text-ink-gray-4 transition-colors duration-150 outline-none',
          'focus-visible:bg-surface-white focus-visible:border-outline-gray-4 focus-visible:shadow-focus-gray',
          'active:bg-surface-white active:shadow-textarea-active',
          'disabled:bg-surface-gray-1 disabled:placeholder:text-ink-gray-3 disabled:cursor-not-allowed',
          'aria-readonly:bg-surface-gray-1 aria-readonly:text-ink-gray-6',
          'aria-invalid:shadow-focus-red aria-invalid:border-outline-red-3 aria-invalid:bg-surface-red-1',
          SIZE_CLASSES[textareaSize],
          VARIANT_CLASSES[variant],
          className,
        )}
        {...rest}
      />
    );
  },
);

