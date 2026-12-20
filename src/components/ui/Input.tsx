import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { Eye, EyeOff } from 'lucide-react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leadingIcon?: ReactNode;
  isPassword?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type = 'text',
      label,
      error,
      helperText,
      leadingIcon,
      isPassword = false,
      disabled,
      id,
      'aria-describedby': describedBy,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const generatedId = useId();
    const inputId = id || generatedId;
    const messageId = `${inputId}-message`;
    const computedType = isPassword ? (showPassword ? 'text' : 'password') : type;

    return (
      <div className="w-full flex flex-col gap-1.5 text-left">
        {label && (
          <label
            htmlFor={inputId}
            className="text-[13px] font-semibold text-ink-primary select-none flex items-center justify-between"
          >
            <span>{label}</span>
          </label>
        )}

        <div className="relative flex items-center w-full">
          {leadingIcon && (
            <div className="absolute left-4 flex items-center justify-center text-ink-secondary pointer-events-none">
              {leadingIcon}
            </div>
          )}

          <input
            id={inputId}
            ref={ref}
            type={computedType}
            disabled={disabled}
            aria-invalid={!!error}
            aria-describedby={[describedBy, (error || helperText) && messageId].filter(Boolean).join(' ') || undefined}
            className={cn(
              'h-[52px] w-full rounded-[12px] bg-surface px-4 text-[14px] text-ink-primary placeholder:text-ink-muted',
              'border border-border-default transition-all duration-150',
              'focus:bg-card focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary',
              'disabled:cursor-not-allowed disabled:opacity-60',
              leadingIcon && 'pl-11',
              (isPassword || error) && 'pr-11',
              error && 'border-error bg-error-bg/40 focus:ring-error',
              className
            )}
            {...props}
          />

          {isPassword && (
            <button
              type="button"
              disabled={disabled}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-1 flex h-11 w-11 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          )}
        </div>

        {error && (
          <p id={messageId} className="text-[12px] font-medium text-error flex items-center gap-1">
            <span>{error}</span>
          </p>
        )}

        {!error && helperText && (
          <p id={messageId} className="text-[12px] text-ink-secondary">{helperText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

