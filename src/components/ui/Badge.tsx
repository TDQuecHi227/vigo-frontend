import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'teal' | 'coral' | 'success' | 'warning' | 'danger' | 'neutral';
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
    teal: 'bg-[#CCFBF1] text-[#0F766E] border-[#99F6E4]',
    coral: 'bg-[#FFDAD2] text-[#AE3115] border-[#FFCDD2]',
    success: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
    warning: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    danger: 'bg-[#FFDAD6] text-[#BA1A1A] border-[#FECDD3]',
    neutral: 'bg-[#F1F5F9] text-[#334155] border-[#E2E8F0]',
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

