import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '@/types/api.types';
import { cn } from '@/utils/cn';
import { Button } from './Button';

export interface PaginationProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({
  meta,
  onPageChange,
  className,
}: PaginationProps) {
  const { page, limit, total, totalPages } = meta;

  if (total <= 0) {
    return null;
  }

  const safeLimit = Math.max(1, limit);
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const startItem = Math.min((safePage - 1) * safeLimit + 1, total);
  const endItem = Math.min(safePage * safeLimit, total);

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-4 pt-2 text-sm text-ink-gray-5',
        className,
      )}
    >
      <span className="font-numeric">
        Showing <strong className="font-medium text-ink-gray-8">{startItem}</strong>
        {'–'}
        <strong className="font-medium text-ink-gray-8">{endItem}</strong> of{' '}
        <strong className="font-medium text-ink-gray-8">{total}</strong>
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          leftIcon={<ChevronLeft strokeWidth={1.5} className="size-4" />}
        >
          Previous
        </Button>
        <span className="font-numeric px-2 text-sm text-ink-gray-7">
          Page {safePage} of {safeTotalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={safePage >= safeTotalPages}
          onClick={() => onPageChange(safePage + 1)}
          rightIcon={<ChevronRight strokeWidth={1.5} className="size-4" />}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

