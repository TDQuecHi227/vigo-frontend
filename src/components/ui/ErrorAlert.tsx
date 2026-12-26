import type { ReactNode } from 'react';
import { CircleAlert, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { cn } from '@/utils/cn';

export interface ErrorAlertProps {
  message: ReactNode;
  title?: ReactNode;
  onRetry?: () => void;
  retrying?: boolean;
  retryLabel?: string;
  variant?: 'default' | 'compact';
  className?: string;
}

export function ErrorAlert({
  message,
  title,
  onRetry,
  retrying = false,
  retryLabel = 'Thử lại',
  variant = 'default',
  className,
}: ErrorAlertProps) {
  if (variant === 'compact') {
    return (
      <div
        role="alert"
        className={cn(
          'space-y-2 rounded-xl border border-error/25 bg-error-bg p-3 text-xs text-ink-primary',
          className
        )}
      >
        <div className="flex items-start gap-2 leading-5">
          <CircleAlert size={16} className="mt-0.5 shrink-0 text-error" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            {title && <p className="font-bold text-ink-primary">{title}</p>}
            <div>{message}</div>
          </div>
        </div>
        {onRetry && (
          <Button
            size="sm"
            variant="secondary"
            disabled={retrying}
            onClick={onRetry}
            leftIcon={<RefreshCw size={13} className={retrying ? 'animate-spin' : ''} />}
          >
            {retryLabel}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-error/30 bg-error-bg p-4 sm:p-5 text-left',
        className
      )}
    >
      <div className="flex items-start gap-3 min-w-0">
        <CircleAlert size={19} className="mt-0.5 shrink-0 text-error" aria-hidden="true" />
        <div className="min-w-0 space-y-0.5">
          {title && <p className="text-sm font-bold text-ink-primary">{title}</p>}
          <div
            className={cn(
              'leading-6',
              title ? 'text-xs text-ink-secondary' : 'text-sm text-ink-primary'
            )}
          >
            {message}
          </div>
        </div>
      </div>

      {onRetry && (
        <div className="shrink-0">
          <Button
            size="sm"
            variant="secondary"
            disabled={retrying}
            onClick={onRetry}
            leftIcon={<RefreshCw size={14} className={retrying ? 'animate-spin' : ''} />}
          >
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
