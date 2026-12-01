import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export function Card({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex flex-col gap-6 rounded-xl border border-outline-gray-1 bg-surface-cards py-6 text-ink-gray-7 shadow-elevation-sm',
        className,
      )}
      {...props}
    />
  );
}

export interface CardSectionProps extends HTMLAttributes<HTMLDivElement> {
  bordered?: boolean;
}

export function CardHeader({
  bordered = false,
  className,
  ...props
}: CardSectionProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 px-6',
        bordered && 'border-b border-outline-gray-1 pb-6',
        className,
      )}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        'text-lg leading-none font-semibold text-ink-gray-8',
        className,
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('text-p-base text-ink-gray-5', className)} {...props} />
  );
}

export function CardContent({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-6', className)} {...props} />;
}

export function CardFooter({
  bordered = false,
  className,
  ...props
}: CardSectionProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 px-6',
        bordered && 'border-t border-outline-gray-1 pt-6',
        className,
      )}
      {...props}
    />
  );
}

