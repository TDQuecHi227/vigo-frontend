import { useEffect, useRef, useState } from 'react';
import { Outlet, Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { authApi } from '@/features/auth/api/authApi';
import { Avatar } from '@/components/ui/Avatar';
import { AquaLogo } from '@/components/ui/AquaLogo';
import { NotificationBell } from '@/features/notifications/components/NotificationBell';
import {
  BookOpen,
  LogOut,
  User,
  Shield,
  ChevronDown,
  X,
  Menu,
  HelpCircle,
} from 'lucide-react';
import { toast } from 'sonner';

export interface AppHeaderLayoutProps {
  onOpenCreateTrip?: () => void;
}

export function AppHeaderLayout() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const avatarButtonRef = useRef<HTMLButtonElement>(null);

  // Close profile dropdown on Escape or outside click
  useEffect(() => {
    if (!isDropdownOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
        avatarButtonRef.current?.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isDropdownOpen]);

  // Close mobile nav drawer on Escape
  useEffect(() => {
    if (!isMobileNavOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMobileNavOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMobileNavOpen]);

  return (
    <div className="min-h-screen bg-surface flex flex-col text-ink-primary">
        {/* Sticky Single-Row White Header */}
        <header className="sticky top-0 z-40 w-full bg-card/95 backdrop-blur-md border-b border-border-subtle">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-4">
            {/* Mobile Hamburger + Logo & Primary Nav */}
            <div className="flex items-center gap-2 sm:gap-6 shrink-0">
              <button
                type="button"
                onClick={() => setIsMobileNavOpen((prev) => !prev)}
                aria-expanded={isMobileNavOpen}
                aria-controls="app-mobile-nav"
                aria-label={isMobileNavOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
                className="md:hidden inline-flex size-11 items-center justify-center rounded-full text-ink-secondary hover:bg-surface hover:text-ink-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {isMobileNavOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5" aria-hidden="true" />
                )}
              </button>

              <Link
                to={isAuthenticated ? '/home' : '/'}
                onClick={() => setIsMobileNavOpen(false)}
                className="min-h-[44px] flex items-center gap-2 group rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <AquaLogo className="h-8 sm:h-9 aspect-[779/248] transition-transform group-hover:scale-105" />
              </Link>

              <nav aria-label="Điều hướng chính" className="hidden md:flex items-center gap-6 text-sm font-semibold">
                <NavLink
                  to={isAuthenticated ? '/home' : '/'}
                  className={({ isActive }) =>
                    `relative min-h-[44px] inline-flex items-center px-1 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded ${
                      isActive ? 'text-primary' : 'text-ink-secondary hover:text-ink-primary'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span>Trang chủ</span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-primary rounded-full"
                        />
                      )}
                    </>
                  )}
                </NavLink>

                <NavLink
                  to="/templates"
                  className={({ isActive }) =>
                    `relative min-h-[44px] inline-flex items-center px-1 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded ${
                      isActive ? 'text-primary' : 'text-ink-secondary hover:text-ink-primary'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span>Lịch trình mẫu</span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-primary rounded-full"
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </nav>
            </div>

            {/* Notification Bell & User Menu */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              {isAuthenticated && user ? (
                <>
                  <NotificationBell />

                  {/* User Profile */}
                  <div className="relative" ref={dropdownRef}>
                    <button
                      ref={avatarButtonRef}
                      type="button"
                      onClick={() => setIsDropdownOpen((prev) => !prev)}
                      aria-expanded={isDropdownOpen}
                      aria-haspopup="menu"
                      className="flex min-h-[44px] items-center gap-2 p-1 pl-2 pr-2.5 rounded-full hover:bg-surface transition-colors border border-border-default cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Avatar src={user.avatarUrl} name={user.displayName} size="sm" presence="online" />
                      <span className="text-xs font-bold text-ink-primary hidden sm:inline max-w-[100px] truncate">
                        {user.displayName}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                    </button>

                    {/* Dropdown Menu */}
                    {isDropdownOpen && (
                      <div
                        role="menu"
                        aria-label="Menu tài khoản"
                        className="absolute right-0 mt-2 w-56 rounded-2xl bg-card p-2 shadow-xl border border-border-default text-left z-50 animate-in fade-in zoom-in-95"
                      >
                        <div className="px-3 py-2 border-b border-border-subtle space-y-0.5">
                          <div className="text-sm font-bold text-ink-primary">{user.displayName}</div>
                          <div className="text-xs text-ink-secondary truncate">{user.email}</div>
                        </div>

                        <div className="py-1">
                          <Link
                            role="menuitem"
                            to="/home"
                            onClick={() => setIsDropdownOpen(false)}
                            className="w-full flex min-h-10 items-center gap-2 px-3 py-2 text-xs font-medium text-ink-primary hover:bg-surface rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <User className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                            Chuyến đi của tôi
                          </Link>
                          <Link
                            role="menuitem"
                            to="/templates"
                            onClick={() => setIsDropdownOpen(false)}
                            className="flex min-h-10 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-ink-primary hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <BookOpen className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                            <span>Lịch trình mẫu</span>
                          </Link>
                          <Link
                            role="menuitem"
                            to="/profile"
                            onClick={() => setIsDropdownOpen(false)}
                            className="w-full flex min-h-10 items-center gap-2 px-3 py-2 text-xs font-medium text-ink-primary hover:bg-surface rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <Shield className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                            Hồ sơ &amp; Bảo mật
                          </Link>
                          <Link
                            role="menuitem"
                            to="/support"
                            onClick={() => setIsDropdownOpen(false)}
                            className="w-full flex min-h-10 items-center gap-2 px-3 py-2 text-xs font-medium text-ink-primary hover:bg-surface rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <HelpCircle className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                            Trợ giúp &amp; Hỗ trợ
                          </Link>
                        </div>

                        <div className="pt-1 border-t border-border-subtle">
                          <button
                            role="menuitem"
                            type="button"
                            onClick={() => {
                              setIsDropdownOpen(false);
                              void authApi.logout().catch(() => undefined);
                              logout();
                              toast.success('Đã đăng xuất thành công!');
                              navigate('/');
                            }}
                            className="w-full flex min-h-10 items-center gap-2 px-3 py-2 text-xs font-semibold text-error hover:bg-error-bg rounded-xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <LogOut className="h-4 w-4" aria-hidden="true" />
                            Đăng xuất
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2 sm:gap-3">
                  <Link
                    to="/login"
                    className="text-xs sm:text-sm font-bold text-ink-primary hover:text-primary transition-colors px-3 py-1.5 min-h-[44px] inline-flex items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center rounded-full bg-primary hover:bg-primary-hover active:bg-primary-active text-white text-xs sm:text-sm px-4 sm:px-5 py-2 font-bold shadow-sm min-h-[44px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    Đăng ký miễn phí
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Navigation Drawer */}
          {isMobileNavOpen && (
            <nav
              id="app-mobile-nav"
              aria-label="Điều hướng di động"
              className="md:hidden border-t border-border-subtle bg-card px-4 py-3 space-y-1 shadow-md"
            >
              <NavLink
                to={isAuthenticated ? '/home' : '/'}
                onClick={() => setIsMobileNavOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center rounded-xl px-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-primary-soft text-primary font-bold'
                      : 'text-ink-primary hover:bg-surface'
                  }`
                }
              >
                Trang chủ
              </NavLink>
              <NavLink
                to="/templates"
                onClick={() => setIsMobileNavOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center rounded-xl px-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-primary-soft text-primary font-bold'
                      : 'text-ink-primary hover:bg-surface'
                  }`
                }
              >
                Lịch trình mẫu
              </NavLink>
              <NavLink
                to="/support"
                onClick={() => setIsMobileNavOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center rounded-xl px-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-primary-soft text-primary font-bold'
                      : 'text-ink-primary hover:bg-surface'
                  }`
                }
              >
                Hỗ trợ
              </NavLink>
            </nav>
          )}
        </header>

        {/* Main Container */}
        <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-7 sm:pt-9 pb-14">
          <Outlet />
        </main>

        {/* Footer */}
        <footer className="border-t border-border-subtle bg-card py-6 text-xs text-ink-secondary">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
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
      </div>
  );
}
