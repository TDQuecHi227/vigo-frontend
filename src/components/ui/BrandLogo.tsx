import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';

export function BrandLogo({ className }: { className?: string }) {
  return (
    <Link to="/" aria-label="ViGo — Trang chủ" className={cn('inline-flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-link', className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-brand-primary text-white"><Compass size={23} strokeWidth={1.8} aria-hidden="true" /></span>
      <span className="text-[27px] font-extrabold tracking-[-0.06em] text-brand-primary-dark">ViGo<span className="text-brand-cta">.</span></span>
    </Link>
  );
}
