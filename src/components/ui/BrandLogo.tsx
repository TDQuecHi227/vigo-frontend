import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  className?: string;
  imgClassName?: string;
  to?: string;
}

export function BrandLogo({ className, imgClassName, to = '/' }: BrandLogoProps) {
  return (
    <Link
      to={to}
      aria-label="ViGo — Trang chủ"
      className={cn(
        'inline-flex items-center gap-2 group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-link',
        className
      )}
    >
      <img
        src="/images/vigo-logo.png"
        alt="ViGo"
        className={cn('h-8 sm:h-9 w-auto object-contain transition-transform group-hover:scale-105', imgClassName)}
      />
    </Link>
  );
}
