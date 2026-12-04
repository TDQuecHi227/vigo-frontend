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
            className="text-[13px] font-semibold text-ink select-none flex items-center justify-between"
          >
            <span>{label}</span>
          </label>
        )}

        <div className="relative flex items-center w-full">
          {leadingIcon && (
            <div className="absolute left-4 flex items-center justify-center text-coastal-slate pointer-events-none">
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
              'h-[52px] w-full rounded-[12px] bg-white px-4 text-[14px] text-ink placeholder:text-coastal-slate',
              'border border-border-input transition-all duration-150',
              'focus:bg-white focus:outline-none focus:ring-2 focus:ring-deep-teal focus:border-deep-teal',
              'disabled:cursor-not-allowed disabled:opacity-60',
              leadingIcon && 'pl-11',
              (isPassword || error) && 'pr-11',
              error && 'border-rose-400 bg-rose-50/30 focus:ring-rose-500',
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
              className="absolute right-1 flex h-11 w-11 items-center justify-center rounded-lg text-coastal-slate transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal disabled:opacity-50"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          )}
        </div>

        {error && (
          <p id={messageId} className="text-[12px] font-medium text-rose-600 flex items-center gap-1">
            <span>{error}</span>
          </p>
        )}

        {!error && helperText && (
          <p id={messageId} className="text-[12px] text-coastal-slate">{helperText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

