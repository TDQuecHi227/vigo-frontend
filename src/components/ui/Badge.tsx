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
    orange: 'bg-[#FFF7ED] text-[#EA580C] border-[#FFEDD5]',
    black: 'bg-slate-900 text-white border-slate-900',
    coral: 'bg-[#FFF7ED] text-[#C2410C] border-[#FFEDD5]',
    success: 'bg-slate-900 text-white border-slate-900',
    warning: 'bg-[#FFF7ED] text-[#C2410C] border-[#FFEDD5]',
    danger: 'bg-slate-100 text-slate-900 border-slate-300',
    neutral: 'bg-[#F1F5F9] text-[#0F172A] border-[#E2E8F0]',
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

