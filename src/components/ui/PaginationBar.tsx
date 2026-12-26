import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from './Button';
import { cn } from '@/utils/cn';

export interface PaginationBarProps {
  page: number;
  totalPages?: number;
  onPageChange: (nextPage: number) => void;
  disabled?: boolean;
  summary?: ReactNode;
  ariaLabel?: string;
  variant?: 'card' | 'attached' | 'divider' | 'plain';
  className?: string;
}

export function PaginationBar({
  page,
  totalPages,
  onPageChange,
  disabled = false,
  summary,
  ariaLabel = 'Phân trang',
  variant = 'plain',
  className,
}: PaginationBarProps) {
  const safeTotalPages = typeof totalPages === 'number' ? totalPages : undefined;
  const isPrevDisabled = disabled || page <= 0;
  const isNextDisabled =
    disabled || safeTotalPages === undefined || page + 1 >= safeTotalPages;
  const pageStatus =
    safeTotalPages !== undefined && safeTotalPages >= page + 1
      ? `Trang ${safeTotalPages > 0 ? page + 1 : 1} / ${Math.max(1, safeTotalPages)}`
      : `Trang ${page + 1}`;

  const variantClasses: Record<NonNullable<PaginationBarProps['variant']>, string> = {
    card: 'rounded-2xl border border-border-subtle bg-card px-4 py-3',
    attached: 'border-t border-border-subtle bg-surface/40 px-4 py-3',
    divider: 'border-t border-border-default pt-4',
    plain: '',
  };

  if (summary !== undefined) {
    return (
      <nav
        aria-label={ariaLabel}
        className={cn(
          'flex flex-wrap items-center justify-between gap-3 text-xs text-ink-secondary',
          variantClasses[variant],
          className
        )}
      >
        <div>{summary}</div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={isPrevDisabled}
            onClick={() => onPageChange(page - 1)}
            leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
          >
            Trang trước
          </Button>
          <span role="status" className="px-2 font-semibold text-ink-primary tabular-nums">
            {pageStatus}
          </span>
          <Button
            size="sm"
            variant="secondary"
            disabled={isNextDisabled}
            onClick={() => onPageChange(page + 1)}
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
          >
            Trang sau
          </Button>
        </div>
      </nav>
    );
  }

  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 text-xs text-ink-secondary',
        variantClasses[variant],
        className
      )}
    >
      <Button
        size="sm"
        variant="secondary"
        disabled={isPrevDisabled}
        onClick={() => onPageChange(page - 1)}
        leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
      >
        Trang trước
      </Button>
      <span role="status" className="font-medium tabular-nums">
        {pageStatus}
      </span>
      <Button
        size="sm"
        variant="secondary"
        disabled={isNextDisabled}
        onClick={() => onPageChange(page + 1)}
        rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
      >
        Trang sau
      </Button>
    </nav>
  );
}
