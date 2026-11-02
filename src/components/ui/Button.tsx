import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'cta' | 'auth' | 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'icon';
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      type = 'button',
      ...props
    },
    ref
  ) => {
    // Base styles
    const baseStyles =
      'inline-flex items-center justify-center font-bold tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none';

    // Variant mapping based strictly on DESIGN.md
    const variantStyles = {
      // Primary Full-Pill CTA (Workspace & General Conversion Actions)
      cta: 'bg-[#E5750E] hover:bg-[#C2410C] text-white rounded-full shadow-sm hover:shadow active:scale-[0.98] focus-visible:ring-[#E5750E]',
      
      // Authentication Submit Button (White surface with royal blue text)
      auth: 'bg-white hover:bg-slate-50 text-[#1E6FD9] border border-slate-200 rounded-full shadow-sm active:scale-[0.99] focus-visible:ring-[#1E6FD9]',
      
      // Primary Brand Teal
      primary: 'bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl shadow-xs active:scale-[0.98] focus-visible:ring-[#0D9488]',
      
      // Secondary Muted
      secondary: 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80 rounded-xl active:scale-[0.98] focus-visible:ring-slate-400',
      
      // Ghost
      ghost: 'bg-transparent hover:bg-slate-100 text-slate-700 rounded-xl focus-visible:ring-slate-300',
      
      // Destructive
      danger: 'bg-rose-600 hover:bg-rose-700 text-white rounded-xl active:scale-[0.98] focus-visible:ring-rose-500',
    };

    // Sizing scale
    const sizeStyles = {
      sm: 'h-9 px-3 text-xs gap-1.5',
      md: 'h-11 px-5 text-sm gap-2',
      lg: 'h-12 px-6 text-base gap-2.5',
      // High-impact CTA height per DESIGN.md (56px)
      xl: 'h-[56px] px-8 text-base gap-3',
      icon: 'h-10 w-10 p-0',
    };

    // Auto select xl height for cta and auth variants if size is default
    const effectiveSize = (variant === 'cta' || variant === 'auth') && size === 'md' ? 'xl' : size;

    return (
      <button
        ref={ref}
        type={type}
        aria-busy={isLoading || undefined}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[effectiveSize], className)}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? (
          <>
            <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin text-current" />
            <span>{children}</span>
          </>
        ) : (
          <>
            {leftIcon && <span className="inline-flex shrink-0 items-center">{leftIcon}</span>}
            <span>{children}</span>
            {rightIcon && <span className="inline-flex shrink-0 items-center">{rightIcon}</span>}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

