import { useState } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { Avatar } from '@/components/ui/Avatar';
import { AquaLogo } from '@/components/ui/AquaLogo';
import { Button } from '@/components/ui/Button';
import { NotificationBell } from '@/features/notifications/components/NotificationBell';
import {
  LogOut,
  User,
  Shield,
  ChevronDown,
} from 'lucide-react';
import { toast } from 'sonner';

export interface AppHeaderLayoutProps {
  onOpenCreateTrip?: () => void;
}

export function AppHeaderLayout() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  return (
    <div className="min-h-screen bg-sand flex flex-col text-ink">
      {/* Sticky Frosted Header */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-border-warm shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-6">
            <Link to={isAuthenticated ? '/home' : '/login'} className="flex items-center gap-2 group rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal focus-visible:ring-offset-2">
              <AquaLogo className="h-8 sm:h-9 aspect-[779/248] transition-transform group-hover:scale-105" />
            </Link>

            {/* Navigation links */}
            <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-ink">
              <Link
                to={isAuthenticated ? '/home' : '/login'}
                className="relative py-1 text-sm font-semibold text-ink group"
              >
                <span>Trang chủ</span>
                <span className="absolute -bottom-1 left-0 h-[2.5px] w-0 bg-deep-teal rounded-full transition-all duration-200 group-hover:w-full" />
              </Link>
              <Link to="/templates" className="py-1 text-sm font-semibold text-ink hover:text-deep-teal">Lịch trình mẫu</Link>
            </nav>
          </div>

          {/* Action buttons & User Menu */}
          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              <>
                <NotificationBell />
                {/* User Profile */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsDropdownOpen((prev) => !prev)}
                    className="flex items-center gap-2 p-1 pl-2 pr-2.5 rounded-full hover:bg-aqua-foam transition-colors border border-border-warm"
                  >
                    <Avatar src={user.avatarUrl} name={user.displayName} size="sm" presence="online" />
                    <span className="text-xs font-bold text-ink hidden sm:inline max-w-[100px] truncate">
                      {user.displayName}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-coastal-slate" />
                  </button>

                  {/* Dropdown Menu */}
                  {isDropdownOpen && (
                    <div
                      className="absolute right-0 mt-2 w-56 rounded-2xl bg-white p-2 shadow-xl border border-border-warm text-left z-50 animate-in fade-in zoom-in-95"
                      onClick={() => setIsDropdownOpen(false)}
                    >
                      <div className="px-3 py-2 border-b border-border-warm space-y-0.5">
                        <div className="text-sm font-bold text-ink">{user.displayName}</div>
                        <div className="text-xs text-coastal-slate truncate">{user.email}</div>
                      </div>

                      <div className="py-1">
                        <Link
                          to="/home"
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-ink hover:bg-aqua-foam rounded-xl"
                        >
                          <User className="h-4 w-4 text-coastal-slate" />
                          Chuyến đi của tôi
                        </Link>
                        <Link to="/templates" className="flex min-h-10 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-ink hover:bg-aqua-foam">Lịch trình mẫu</Link>
                        <Link
                          to="/profile"
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-ink hover:bg-aqua-foam rounded-xl"
                        >
                          <Shield className="h-4 w-4 text-coastal-slate" />
                          Hồ sơ &amp; Bảo mật
                        </Link>
                      </div>

                      <div className="pt-1 border-t border-border-warm">
                        <button
                          type="button"
                          onClick={() => {
                            logout();
                            toast.success('Đã đăng xuất thành công!');
                            navigate('/');
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl"
                        >
                          <LogOut className="h-4 w-4" />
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
                  className="text-xs sm:text-sm font-bold text-ink hover:text-deep-teal transition-colors px-2.5 py-1.5 focus:outline-none"
                >
                  Đăng nhập
                </Link>
                <Link to="/login">
                  <Button
                    variant="cta"
                    size="sm"
                    className="text-xs sm:text-sm px-4 sm:px-5 py-2 font-bold shadow-sm"
                  >
                    Đăng ký miễn phí
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-border-warm bg-white py-6 text-center text-xs text-coastal-slate">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-ink">ViGo</span>
            <span>• Nền tảng lập kế hoạch du lịch cộng tác</span>
          </div>
          <div className="text-coastal-slate">
            © 2026 ViGo Inc. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
