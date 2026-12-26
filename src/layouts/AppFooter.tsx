import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';

export interface AppFooterProps {
  maxWidthClassName?: string;
  className?: string;
}

export function AppFooter({
  maxWidthClassName = 'max-w-7xl',
  className,
}: AppFooterProps) {
  return (
    <footer
      className={cn(
        'border-t border-border-subtle bg-card py-5 px-4 sm:px-6 lg:px-8 text-xs text-ink-secondary',
        className
      )}
    >
      <div
        className={cn(
          'mx-auto flex flex-col sm:flex-row items-center justify-between gap-3',
          maxWidthClassName
        )}
      >
        <div className="flex items-center gap-2">
          <span className="font-bold text-ink-primary">ViGo</span>
          <span>• Nền tảng lập kế hoạch du lịch cộng tác</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <Link
            to="/support"
            className="hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
          >
            Hỗ trợ
          </Link>
          <Link
            to="/terms"
            className="hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
          >
            Điều khoản
          </Link>
          <Link
            to="/privacy"
            className="hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
          >
            Bảo mật
          </Link>
          <span aria-hidden="true" className="hidden sm:inline text-border-default">
            |
          </span>
          <span>© 2026 ViGo. Bảo lưu mọi quyền.</span>
        </div>
      </div>
    </footer>
  );
}
