import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Flag,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { authApi } from '@/features/auth/api/authApi';

const ADMIN_NAV_ITEMS = [
  { to: '/admin/users', label: 'Tài khoản', icon: Users },
  { to: '/admin/itinerary-templates', label: 'Lịch trình mẫu', icon: BookOpen },
  { to: '/admin/reports', label: 'Báo cáo vi phạm', icon: Flag },
] as const;

export function AdminShellLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    setIsMobileMenuOpen(false);
    void authApi.logout().catch(() => undefined);
    logout();
    toast.success('Đã đăng xuất thành công!');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-page text-ink-primary flex flex-col lg:flex-row">
      {isMobileMenuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-ink-primary/45 backdrop-blur-2xs lg:hidden"
        />
      )}

      <aside
        aria-label="Thanh điều hướng quản trị"
        className={`fixed inset-y-0 left-0 z-50 w-[260px] shrink-0 bg-surface border-r border-border-subtle px-4 py-5 flex flex-col gap-5 overflow-y-auto transition-transform duration-200 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0 ${
          isMobileMenuOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary border border-primary/20">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-ink-primary">ViGo Admin</div>
              <div className="truncate text-xs text-ink-secondary">Quản trị hệ thống</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-label="Đóng menu quản trị"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-card text-ink-secondary hover:border-border-default hover:text-ink-primary lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Chức năng quản trị" className="flex flex-col gap-1">
          {ADMIN_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setIsMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isActive
                    ? 'bg-card text-ink-primary shadow-2xs border border-border-subtle'
                    : 'text-ink-secondary hover:bg-card/60 hover:text-ink-primary'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-2 border-t border-border-subtle pt-4">
          <Link
            to="/home"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-secondary hover:bg-card/60 hover:text-ink-primary transition-colors"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Về trang chủ ViGo</span>
          </Link>

          <div className="flex items-center justify-between gap-2 rounded-xl bg-card border border-border-subtle px-3 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <Avatar src={user?.avatarUrl} name={user?.displayName || 'Admin'} size="sm" />
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-ink-primary">
                  {user?.displayName || 'Quản trị viên'}
                </div>
                <div className="truncate text-[11px] text-ink-secondary">
                  {user?.email || 'ADMIN'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Đăng xuất"
              aria-label="Đăng xuất"
              className="p-1.5 rounded-lg text-ink-secondary hover:text-error hover:bg-error-bg transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1 flex flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border-subtle bg-surface/90 backdrop-blur-sm px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Mở menu quản trị"
            className="inline-flex size-10 items-center justify-center rounded-xl border border-border-subtle bg-card text-ink-primary"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="text-sm font-bold text-ink-primary">ViGo Admin</span>
          <Link
            to="/home"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Trang chủ
          </Link>
        </header>

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
