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
      'inline-flex items-center justify-center font-bold tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer';

    // Variant mapping based on Aqua Splash palette (DESIGN.md & design.json)
    const variantStyles = {
      // Primary Full-Pill CTA: Soft Coral with Deep Ink text (5.05:1 AA)
      cta: 'bg-soft-coral hover:bg-soft-coral-hover text-ink rounded-full shadow-sm hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] focus-visible:ring-deep-teal',

      // Authentication Submit Button: White surface with Authentication Link Blue text (gentle, no hover tint)
      auth: 'bg-white hover:bg-white active:bg-white text-link-blue border-0 shadow-none rounded-full cursor-pointer focus-visible:ring-link-blue',

      // Primary Workspace Action: Deep Teal
      primary: 'bg-deep-teal hover:bg-deep-teal-hover text-white rounded-xl shadow-sm active:scale-[0.98] focus-visible:ring-deep-teal',

      // Secondary: Aqua Mist pill/rounded with Deep Teal text and Aqua Splash border
      secondary: 'bg-aqua-mist hover:bg-aqua-splash/45 text-deep-teal border border-aqua-splash rounded-xl active:scale-[0.98] focus-visible:ring-deep-teal',

      // Ghost
      ghost: 'bg-transparent hover:bg-aqua-foam text-coastal-slate hover:text-ink rounded-xl focus-visible:ring-deep-teal',

      // Destructive
      danger: 'bg-rose-700 hover:bg-rose-800 text-white rounded-xl active:scale-[0.98] focus-visible:ring-rose-700',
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

