import { forwardRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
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
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
    const computedType = isPassword ? (showPassword ? 'text' : 'password') : type;

    return (
      <div className="w-full flex flex-col gap-1.5 text-left">
        {label && (
          <label
            htmlFor={inputId}
            className="text-[13px] font-semibold text-slate-800 select-none flex items-center justify-between"
          >
            <span>{label}</span>
          </label>
        )}

        <div className="relative flex items-center w-full">
          {leadingIcon && (
            <div className="absolute left-4 flex items-center justify-center text-slate-400 pointer-events-none">
              {leadingIcon}
            </div>
          )}

          <input
            id={inputId}
            ref={ref}
            type={computedType}
            disabled={disabled}
            aria-invalid={!!error}
            className={cn(
              // DESIGN.md standard: h-[52px], rounded-[12px], bg-[#F1F5F9], border #E2E8F0
              'h-[52px] w-full rounded-[12px] bg-[#F1F5F9] px-4 text-[14px] text-slate-900 placeholder:text-slate-400',
              'border border-[#E2E8F0] transition-all duration-150',
              'focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E6FD9] focus:border-transparent',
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
              tabIndex={-1}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3.5 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-md"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          )}
        </div>

        {error && (
          <p className="text-[12px] font-medium text-rose-600 flex items-center gap-1">
            <span>{error}</span>
          </p>
        )}

        {!error && helperText && (
          <p className="text-[12px] text-slate-500">{helperText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

