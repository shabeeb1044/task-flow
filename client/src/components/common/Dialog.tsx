import { useEffect, useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button } from './Button';

export type DialogSize = 'sm' | 'default' | 'lg' | 'xl';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  size?: DialogSize;
  preventClose?: boolean;
  footer?: ReactNode;
  children?: ReactNode;
  className?: string;
}

const DIALOG_WIDTH: Record<DialogSize, string> = {
  sm: 'sm:max-w-xs',
  default: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-3xl',
};

export function Dialog({
  open,
  onClose,
  title,
  description,
  size = 'default',
  preventClose = false,
  footer,
  children,
  className,
}: DialogProps) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !preventClose) {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose, preventClose]);

  if (!open) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descriptionId : undefined}
    >
      <div
        className="fixed inset-0 bg-black-200 transition-opacity duration-200 dark:bg-black-700"
        onClick={() => {
          if (!preventClose) {
            onClose();
          }
        }}
        aria-hidden="true"
      />
      <div
        className={cn(
          'relative z-10 flex max-h-[90vh] w-full max-w-[calc(100%-2rem)] flex-col gap-4 overflow-y-auto rounded-xl border border-outline-gray-modals bg-surface-modal p-6 shadow-elevation-xl transition-all duration-200',
          DIALOG_WIDTH[size],
          className,
        )}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={preventClose}
          aria-label="Close dialog"
          className="absolute top-4 right-4 inline-flex size-7 cursor-pointer items-center justify-center rounded-xs text-ink-gray-5 opacity-70 transition-opacity duration-150 hover:bg-surface-gray-2 hover:opacity-100 focus-visible:shadow-focus-gray disabled:pointer-events-none disabled:opacity-30 outline-none"
        >
          <X strokeWidth={1.5} className="size-4" />
        </button>

        {title || description ? (
          <div className="flex flex-col gap-2 pe-6">
            {title ? (
              <h2
                id={titleId}
                className="text-2xl leading-6 font-semibold text-ink-gray-8"
              >
                {title}
              </h2>
            ) : null}
            {description ? (
              <p id={descriptionId} className="text-p-base text-ink-gray-5">
                {description}
              </p>
            ) : null}
          </div>
        ) : null}

        {children !== undefined && children !== null ? (
          <div>{children}</div>
        ) : null}

        {footer ? (
          <div className="flex items-center justify-end gap-2 pt-2">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  isLoading?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  isLoading = false,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="default"
      preventClose={isLoading}
      footer={
        <>
          <Button
            variant="outline"
            theme="gray"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant="solid"
            theme={destructive ? 'red' : 'blue'}
            onClick={onConfirm}
            isLoading={isLoading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}
