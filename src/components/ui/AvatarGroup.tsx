import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';
import { Avatar } from './Avatar';

export interface AvatarGroupItem {
  id?: string;
  src?: string;
  name?: string;
}

export interface AvatarGroupProps extends HTMLAttributes<HTMLDivElement> {
  users: AvatarGroupItem[];
  max?: number;
  size?: 'sm' | 'md' | 'lg';
}

export function AvatarGroup({
  className,
  users = [],
  max = 3,
  size = 'md',
  ...props
}: AvatarGroupProps) {
  const visible = users.slice(0, max);
  const remaining = users.length - max;

  const sizeStyles = {
    sm: 'h-7 w-7 text-[10px]',
    md: 'h-8 w-8 text-xs',
    lg: 'h-10 w-10 text-sm',
  };

  return (
    <div className={cn('flex items-center -space-x-2', className)} {...props}>
      {visible.map((user, idx) => (
        <Avatar
          key={user.id || idx}
          src={user.src}
          name={user.name}
          size={size}
          className="hover:z-10 transition-transform hover:scale-105"
        />
      ))}
      {remaining > 0 && (
        <div
          className={cn(
            'relative inline-flex items-center justify-center rounded-full bg-aqua-foam font-bold text-coastal-slate ring-2 ring-white select-none hover:z-10',
            sizeStyles[size]
          )}
          title={`${remaining} thành viên khác`}
        >
          +{remaining}
        </div>
      )}
    </div>
  );
}

