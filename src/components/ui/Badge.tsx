import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'orange' | 'black' | 'coral' | 'success' | 'warning' | 'danger' | 'neutral';
  size?: 'sm' | 'md';
  icon?: ReactNode;
}

export function Badge({
  className,
  variant = 'neutral',
  size = 'md',
  icon,
  children,
  ...props
}: BadgeProps) {
  const variantStyles = {
    orange: 'bg-food-amber-bg text-food-amber-text border-[#FDE68A]',
    black: 'bg-ink text-white border-ink',
    coral: 'bg-soft-coral/15 text-ink border-soft-coral/45',
    success: 'bg-consensus-mint text-consensus-emerald border-consensus-border',
    warning: 'bg-food-amber-bg text-food-amber-text border-[#FDE68A]',
    danger: 'bg-rose-50 text-rose-800 border-rose-200',
    neutral: 'bg-aqua-mist text-deep-teal-hover border-aqua-splash',
  };

  const sizeStyles = {
    sm: 'text-[11px] px-2 py-0.5 tracking-wider uppercase font-bold',
    md: 'text-[12px] px-2.5 py-1 font-semibold',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-solid select-none leading-none',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}

