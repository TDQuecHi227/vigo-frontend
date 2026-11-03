import { useState } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import {
  Bell,
  Search,
  LogOut,
  User,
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

  const handleNotificationClick = () => {
    toast.info('Trung tâm thông báo (SSE)', {
      description: 'Hệ thống thông báo thời gian thực sẽ được kết nối ở Giai đoạn 9.',
    });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col text-slate-900">
      {/* Sticky Frosted Header */}
      <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-[#E2E8F0] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-6">
            <Link to={isAuthenticated ? '/dashboard' : '/login'} className="flex items-center gap-2 group">
              <img
                src="/images/vigo-logo.png"
                alt="ViGo"
                className="h-8 sm:h-9 w-auto object-contain transition-transform group-hover:scale-105"
              />
            </Link>

            {/* Navigation links */}
            <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-900">
              <Link
                to={isAuthenticated ? '/dashboard' : '/login'}
                className="relative py-1 text-sm font-semibold text-slate-900 group"
              >
                <span>Khám phá</span>
                <span className="absolute -bottom-1 left-0 h-[2.5px] w-0 bg-[#FF6500] rounded-full transition-all duration-200 group-hover:w-full" />
              </Link>
              <Link
                to="/"
                className="relative py-1 text-sm font-semibold text-slate-900 group"
              >
                <span>Giới thiệu</span>
                <span className="absolute -bottom-1 left-0 h-[2.5px] w-0 bg-[#FF6500] rounded-full transition-all duration-200 group-hover:w-full" />
              </Link>
            </nav>
          </div>

          {/* Omnibox Search Bar */}
          <div className="hidden sm:flex flex-1 max-w-md mx-4">
            <div className="relative w-full flex items-center">
              <Search className="absolute left-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Tìm kiếm chuyến đi, điểm đến du lịch... (⌘K)"
                className="w-full h-10 pl-10 pr-4 rounded-full bg-slate-100 border border-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#FF6500] focus:outline-none focus:ring-2 focus:ring-[#FF6500]/20 transition-all"
              />
            </div>
          </div>

          {/* Action buttons & User Menu */}
          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              <>
                {/* Notification Bell */}
                <button
                  type="button"
                  onClick={handleNotificationClick}
                  className="relative p-2 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                  aria-label="Thông báo"
                >
                  <Bell className="h-5 w-5" />
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#FF6500] ring-2 ring-white" />
                </button>

                {/* User Profile */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsDropdownOpen((prev) => !prev)}
                    className="flex items-center gap-2 p-1 pl-2 pr-2.5 rounded-full hover:bg-slate-100 transition-colors border border-slate-200/60"
                  >
                    <Avatar src={user.avatarUrl} name={user.displayName} size="sm" presence="online" />
                    <span className="text-xs font-bold text-slate-800 hidden sm:inline max-w-[100px] truncate">
                      {user.displayName}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                  </button>

                  {/* Dropdown Menu */}
                  {isDropdownOpen && (
                    <div
                      className="absolute right-0 mt-2 w-56 rounded-2xl bg-white p-2 shadow-xl border border-slate-200 text-left z-50 animate-in fade-in zoom-in-95"
                      onClick={() => setIsDropdownOpen(false)}
                    >
                      <div className="px-3 py-2 border-b border-slate-100 space-y-0.5">
                        <div className="text-sm font-bold text-slate-900">{user.displayName}</div>
                        <div className="text-xs text-slate-500 truncate">{user.email}</div>
                      </div>

                      <div className="py-1">
                        <Link
                          to="/dashboard"
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl"
                        >
                          <User className="h-4 w-4 text-slate-400" />
                          Chuyến đi của tôi
                        </Link>
                      </div>

                      <div className="pt-1 border-t border-slate-100">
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
                  className="text-xs sm:text-sm font-bold text-slate-900 hover:text-[#FF6500] transition-colors px-2.5 py-1.5 focus:outline-none"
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
      <footer className="border-t border-[#E2E8F0] bg-white py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">ViGo</span>
            <span>• Nền tảng lập kế hoạch du lịch cộng tác</span>
          </div>
          <div className="text-slate-400">
            © 2026 ViGo Inc. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
