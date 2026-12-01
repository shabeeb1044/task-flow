import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

export type ButtonVariant = 'solid' | 'subtle' | 'outline' | 'ghost' | 'link';
export type ButtonTheme = 'gray' | 'blue' | 'red' | 'green';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  theme?: ButtonTheme;
  size?: ButtonSize;
  iconOnly?: boolean;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const SIZE_CLASSES: Record<ButtonSize, { normal: string; iconOnly: string; spinner: string }> = {
  sm: {
    normal: 'h-7 px-2 py-0 text-base rounded [&_svg]:size-4',
    iconOnly: 'size-7 px-0 py-0 rounded [&_svg]:size-4',
    spinner: 'size-4',
  },
  md: {
    normal: 'h-8 px-2.5 py-0 text-base rounded [&_svg]:size-4.5',
    iconOnly: 'size-8 px-0 py-0 rounded [&_svg]:size-4.5',
    spinner: 'size-4',
  },
  lg: {
    normal: 'h-10 px-3 py-0 text-lg rounded-md [&_svg]:size-5',
    iconOnly: 'size-10 px-0 py-0 rounded-md [&_svg]:size-5',
    spinner: 'size-5',
  },
  xl: {
    normal: 'h-11.5 px-3.5 py-0 text-xl rounded-lg [&_svg]:size-6',
    iconOnly: 'size-11.5 px-0 py-0 rounded-lg [&_svg]:size-6',
    spinner: 'size-5',
  },
  '2xl': {
    normal: 'h-13 px-3.5 py-0 text-2xl rounded-xl [&_svg]:size-6',
    iconOnly: 'size-13 px-0 py-0 rounded-xl [&_svg]:size-6',
    spinner: 'size-6',
  },
};

const VARIANT_THEME_CLASSES: Record<ButtonVariant, Record<ButtonTheme, string>> = {
  solid: {
    gray: 'bg-surface-gray-7 text-ink-white hover:bg-surface-gray-6 active:bg-surface-gray-5 focus-visible:shadow-focus-gray',
    blue: 'bg-surface-blue-5 text-white hover:bg-surface-blue-6 active:bg-surface-blue-7 focus-visible:shadow-focus-blue',
    red: 'bg-surface-red-5 text-white hover:bg-surface-red-6 active:bg-surface-red-7 focus-visible:shadow-focus-red',
    green: 'bg-surface-green-5 text-white hover:bg-surface-green-6 active:bg-surface-green-7 focus-visible:shadow-focus-green',
  },
  subtle: {
    gray: 'bg-surface-gray-2 text-ink-gray-8 hover:bg-surface-gray-3 active:bg-surface-gray-4 focus-visible:shadow-focus-gray',
    blue: 'bg-surface-blue-1 text-ink-blue-3 hover:bg-surface-blue-2 focus-visible:shadow-focus-blue',
    red: 'bg-surface-red-1 text-ink-red-3 hover:bg-surface-red-2 focus-visible:shadow-focus-red',
    green: 'bg-surface-green-1 text-ink-green-3 hover:bg-surface-green-2 focus-visible:shadow-focus-green',
  },
  outline: {
    gray: 'border border-outline-gray-2 bg-surface-white text-ink-gray-8 hover:bg-surface-gray-1 hover:border-outline-gray-3 active:bg-surface-gray-2 focus-visible:shadow-focus-gray',
    blue: 'border border-outline-blue-3 bg-surface-white text-ink-blue-2 hover:bg-surface-blue-1 focus-visible:shadow-focus-blue',
    red: 'border border-outline-red-3 bg-surface-white text-ink-red-2 hover:bg-surface-red-1 focus-visible:shadow-focus-red',
    green: 'border border-outline-green-3 bg-surface-white text-ink-green-2 hover:bg-surface-green-1 focus-visible:shadow-focus-green',
  },
  ghost: {
    gray: 'bg-transparent text-ink-gray-7 hover:bg-surface-gray-2 hover:text-ink-gray-8 active:bg-surface-gray-3 focus-visible:shadow-focus-gray',
    blue: 'bg-transparent text-ink-blue-2 hover:bg-surface-blue-1 focus-visible:shadow-focus-blue',
    red: 'bg-transparent text-ink-red-2 hover:bg-surface-red-1 focus-visible:shadow-focus-red',
    green: 'bg-transparent text-ink-green-2 hover:bg-surface-green-1 focus-visible:shadow-focus-green',
  },
  link: {
    gray: 'bg-transparent text-ink-gray-7 underline-offset-4 hover:underline hover:text-ink-gray-8 focus-visible:shadow-focus-gray',
    blue: 'bg-transparent text-ink-blue-2 underline-offset-4 hover:underline focus-visible:shadow-focus-blue',
    red: 'bg-transparent text-ink-red-2 underline-offset-4 hover:underline focus-visible:shadow-focus-red',
    green: 'bg-transparent text-ink-green-2 underline-offset-4 hover:underline focus-visible:shadow-focus-green',
  },
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = 'solid',
      theme = 'gray',
      size = 'md',
      iconOnly = false,
      isLoading = false,
      leftIcon,
      rightIcon,
      disabled,
      className,
      type = 'button',
      children,
      ...rest
    },
    ref,
  ) {
    const sizeSpec = SIZE_CLASSES[size];

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 font-medium whitespace-nowrap transition-colors duration-150 outline-none select-none',
          'disabled:pointer-events-none disabled:bg-surface-gray-2 disabled:text-ink-gray-4 disabled:border-transparent',
          'aria-invalid:shadow-focus-red aria-invalid:border-outline-red-3',
          iconOnly ? sizeSpec.iconOnly : sizeSpec.normal,
          VARIANT_THEME_CLASSES[variant][theme],
          className,
        )}
        {...rest}
      >
        {isLoading ? (
          <Loader2
            strokeWidth={1.5}
            className={cn('animate-spin', sizeSpec.spinner)}
          />
        ) : (
          leftIcon
        )}
        {children}
        {!isLoading && rightIcon}
      </button>
    );
  },
);

