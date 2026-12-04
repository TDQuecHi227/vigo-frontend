import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';
import { AquaLogo } from './AquaLogo';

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
        'inline-flex items-center gap-2 group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal focus-visible:ring-offset-2',
        className
      )}
    >
      <AquaLogo
        className={cn(
          'h-8 sm:h-9 aspect-[779/248] transition-transform group-hover:scale-105',
          imgClassName
        )}
      />
    </Link>
  );
}
