import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
  src?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  presence?: 'online' | 'offline' | 'idle';
}

export function Avatar({
  className,
  src,
  name,
  size = 'md',
  presence,
  ...props
}: AvatarProps) {
  const sizeStyles = {
    sm: 'h-7 w-7 text-[10px]',
    md: 'h-8 w-8 text-xs',
    lg: 'h-10 w-10 text-sm',
    xl: 'h-12 w-12 text-base',
  };

  const dotSize = {
    sm: 'h-2 w-2 ring-1',
    md: 'h-2.5 w-2.5 ring-1.5',
    lg: 'h-3 w-3 ring-2',
    xl: 'h-3.5 w-3.5 ring-2',
  };

  const presenceColors = {
    online: 'bg-consensus-emerald',
    idle: 'bg-amber-500',
    offline: 'bg-border-input',
  };

  const initials = name
    ? name
        .split(' ')
        .map((n) => n[0])
        .slice(-2)
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <div
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full bg-aqua-mist font-bold text-deep-teal ring-2 ring-white select-none overflow-visible',
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {src ? (
        <img
          src={src}
          alt={name || 'Avatar'}
          className="h-full w-full rounded-full object-cover"
          loading="lazy"
        />
      ) : (
        <span>{initials}</span>
      )}

      {presence && (
        <span
          className={cn(
            'absolute bottom-0 right-0 rounded-full ring-white',
            dotSize[size],
            presenceColors[presence]
          )}
        />
      )}
    </div>
  );
}

