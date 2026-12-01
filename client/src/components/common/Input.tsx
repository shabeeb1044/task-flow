import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export type InputSize = 'sm' | 'md' | 'lg';
export type InputVariant = 'subtle' | 'outline';

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  inputSize?: InputSize;
  variant?: InputVariant;
  error?: string;
}

const SIZE_CLASSES: Record<InputSize, string> = {
  sm: 'h-7 py-1.5 px-2 text-base rounded',
  md: 'h-8 py-2 px-2.5 text-base rounded',
  lg: 'h-10 py-[11px] px-3 text-lg rounded-md',
};

const VARIANT_CLASSES: Record<InputVariant, string> = {
  subtle:
    'border border-transparent bg-surface-gray-2 hover:bg-surface-gray-3',
  outline:
    'border border-outline-gray-2 bg-surface-white hover:border-outline-gray-3',
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    inputSize = 'md',
    variant = 'subtle',
    error,
    className,
    readOnly,
    ...rest
  },
  ref,
) {
  return (
    <input
      ref={ref}
      readOnly={readOnly}
      aria-invalid={Boolean(error) || rest['aria-invalid']}
      aria-readonly={readOnly || rest['aria-readonly']}
      className={cn(
        'w-full text-ink-gray-8 placeholder:text-ink-gray-4 transition-colors duration-150 outline-none',
        'focus-visible:bg-surface-white focus-visible:border-outline-gray-4 focus-visible:shadow-focus-gray',
        'active:bg-surface-white',
        'disabled:bg-surface-gray-1 disabled:placeholder:text-ink-gray-3 disabled:cursor-not-allowed disabled:opacity-80',
        'aria-readonly:bg-surface-gray-1 aria-readonly:text-ink-gray-6',
        'aria-invalid:shadow-focus-red aria-invalid:border-outline-red-3 aria-invalid:bg-surface-red-1',
        SIZE_CLASSES[inputSize],
        VARIANT_CLASSES[variant],
        className,
      )}
      {...rest}
    />
  );
});

export interface FormFieldProps {
  label?: string;
  htmlFor?: string;
  description?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export function FormField({
  label,
  htmlFor,
  description,
  error,
  required = false,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label ? (
        <label
          htmlFor={htmlFor}
          className="text-sm font-medium text-ink-gray-6"
        >
          {label}
          {required ? <span className="ms-0.5 text-ink-red-2">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p role="alert" className="text-p-xs text-ink-red-2">
          {error}
        </p>
      ) : description ? (
        <p className="text-p-xs text-ink-gray-5">{description}</p>
      ) : null}
    </div>
  );
}

