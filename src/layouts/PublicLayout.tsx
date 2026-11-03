import { Outlet, Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { ArrowRight } from 'lucide-react';

export function PublicLayout() {
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col text-slate-900">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <img
              src="/images/vigo-logo.png"
              alt="ViGo"
              className="h-8 sm:h-9 w-auto object-contain transition-transform group-hover:scale-105"
            />
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-900">
            <a
              href="#tinh-nang"
              className="relative py-1 text-sm font-semibold text-slate-900 group"
            >
              <span>Tính năng</span>
              <span className="absolute -bottom-1 left-0 h-[2.5px] w-0 bg-[#FF6500] rounded-full transition-all duration-200 group-hover:w-full" />
            </a>
            <Link
              to={isAuthenticated ? '/dashboard' : '/login'}
              className="relative py-1 text-sm font-semibold text-slate-900 group"
            >
              <span>Khám phá</span>
              <span className="absolute -bottom-1 left-0 h-[2.5px] w-0 bg-[#FF6500] rounded-full transition-all duration-200 group-hover:w-full" />
            </Link>
          </nav>

          {/* Action CTAs */}
          <div className="flex items-center gap-2 sm:gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button
                  variant="cta"
                  size="sm"
                  className="text-xs sm:text-sm px-5"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Vào Bảng Điều Khiển
                </Button>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-xs sm:text-sm font-bold text-slate-900 hover:text-[#FF6500] transition-colors px-3 py-2 rounded-full focus:outline-none"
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
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Public Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white py-12 text-slate-600 text-xs sm:text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-8 text-left">
          <div className="space-y-3 col-span-2 md:col-span-1">
            <Link to="/" className="inline-block">
              <img
                src="/images/vigo-logo.png"
                alt="ViGo"
                className="h-8 w-auto object-contain"
              />
            </Link>
            <p className="text-xs text-slate-500 leading-relaxed">
              Ứng dụng lập kế hoạch du lịch nhóm thông minh, đồng thuận lịch trình và chia sẻ chi phí minh bạch.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">Khám phá</div>
            <ul className="space-y-1.5 text-xs text-slate-500">
              <li><Link to={isAuthenticated ? '/dashboard' : '/login'} className="hover:text-[#FF6500]">Điểm đến nổi bật</Link></li>
              <li><Link to={isAuthenticated ? '/dashboard' : '/login'} className="hover:text-[#FF6500]">Lịch trình mẫu</Link></li>
              <li><Link to={isAuthenticated ? '/dashboard' : '/login'} className="hover:text-[#FF6500]">Cộng đồng du lịch</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">Tính năng</div>
            <ul className="space-y-1.5 text-xs text-slate-500">
              <li><a href="#tinh-nang" className="hover:text-[#FF6500]">Biểu quyết Smart Dropzone</a></li>
              <li><a href="#tinh-nang" className="hover:text-[#FF6500]">Bản đồ số Google Maps</a></li>
              <li><a href="#tinh-nang" className="hover:text-[#FF6500]">Quyết toán chi phí nhóm</a></li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">Pháp lý</div>
            <ul className="space-y-1.5 text-xs text-slate-500">
              <li><span className="hover:text-[#FF6500] cursor-pointer">Điều khoản dịch vụ</span></li>
              <li><span className="hover:text-[#FF6500] cursor-pointer">Chính sách bảo mật</span></li>
              <li><span className="hover:text-[#FF6500] cursor-pointer">Hỗ trợ khách hàng</span></li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
          <div>© 2026 ViGo Inc. Thiết kế theo tiêu chuẩn Stitch & DESIGN.md.</div>
          <div>Phiên bản 1.0.0 • Giai đoạn 2 Trip</div>
        </div>
      </footer>
    </div>
  );
}
