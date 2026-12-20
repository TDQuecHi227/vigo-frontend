import { forwardRef, useId, type FocusEventHandler } from 'react';
import { cn } from '@/utils/cn';

export interface VndInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  leadingIcon?: React.ReactNode;
  placeholder?: string;
  name?: string;
  id?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  inputClassName?: string;
  showSuffix?: boolean;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  value: string | number | undefined | null;
  onValueChange: (rawDigits: string, numericValue: number | undefined) => void;
}

function extractDigits(value: string | number | undefined | null): string {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(Math.max(0, Math.trunc(value))) : '';
  }
  if (typeof value === 'string') {
    return value.replace(/\D/g, '');
  }
  return '';
}

export const VndInput = forwardRef<HTMLInputElement, VndInputProps>(
  (
    {
      label,
      error,
      helperText,
      leadingIcon,
      placeholder,
      name,
      id,
      disabled,
      required,
      className,
      inputClassName,
      showSuffix = true,
      onBlur,
      value,
      onValueChange,
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const messageId = `${inputId}-message`;
    const rawDigits = extractDigits(value);
    const displayValue = rawDigits ? new Intl.NumberFormat('vi-VN').format(Number(rawDigits)) : '';

    return (
      <div className={cn('w-full flex flex-col gap-1.5 text-left', className)}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-[13px] font-semibold text-ink-primary select-none flex items-center justify-between"
          >
            <span>{label}</span>
          </label>
        )}

        {name && <input type="hidden" name={name} value={rawDigits} />}

        <div className="relative flex items-center w-full">
          {leadingIcon && (
            <div className="absolute left-4 flex items-center justify-center text-ink-secondary pointer-events-none">
              {leadingIcon}
            </div>
          )}

          <input
            id={inputId}
            ref={ref}
            type="text"
            inputMode="numeric"
            disabled={disabled}
            required={required}
            placeholder={placeholder}
            value={displayValue}
            onBlur={onBlur}
            onChange={(e) => {
              const raw = e.target.value.replace(/\D/g, '').slice(0, 15);
              onValueChange(raw, raw ? Number(raw) : undefined);
            }}
            aria-invalid={!!error}
            aria-describedby={(error || helperText) ? messageId : undefined}
            className={cn(
              'h-[52px] w-full rounded-[12px] bg-surface px-4 text-[14px] tabular-nums text-ink-primary placeholder:text-ink-muted',
              'border border-border-default transition-all duration-150',
              'focus:bg-card focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary',
              'disabled:cursor-not-allowed disabled:opacity-60',
              leadingIcon && 'pl-11',
              showSuffix && 'pr-9',
              error && 'border-error bg-error-bg/40 focus:ring-error',
              inputClassName
            )}
          />

          {showSuffix && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3.5 text-xs font-bold text-ink-muted"
            >
              ₫
            </span>
          )}
        </div>

        {error && (
          <p id={messageId} className="text-[12px] font-medium text-error flex items-center gap-1">
            <span>{error}</span>
          </p>
        )}

        {!error && helperText && (
          <p id={messageId} className="text-[12px] text-ink-secondary">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

VndInput.displayName = 'VndInput';
