import { useEffect, useRef, useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { marketingCtaLinkClass } from '@/features/marketing/components/marketingStyles';
import { AquaLogo } from '@/components/ui/AquaLogo';
import { cn } from '@/utils/cn';

const NAV_ITEMS = [
  { to: '/#xem-truoc', label: 'Xem thử' },
  { to: '/#tinh-nang', label: 'Tính năng' },
  { to: '/#diem-den', label: 'Lịch trình mẫu' },
  { to: '/support', label: 'Hỗ trợ' },
] as const;

const footerLinkClass =
  'inline-flex items-center min-h-[44px] py-1 hover:text-marketing-accent hover:underline rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marketing-accent focus-visible:ring-offset-2';

const headerNavLinkClass =
  'min-h-[44px] px-3 inline-flex items-center text-sm font-semibold text-slate-700 hover:text-marketing-accent rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marketing-accent focus-visible:ring-offset-2';

const mobileNavLinkClass =
  'min-h-[44px] px-3 flex items-center text-sm font-semibold text-slate-800 hover:bg-marketing-surface hover:text-marketing-accent rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marketing-accent';

const PAGE_SCROLL_ROUTES = new Set(['/', '/terms', '/privacy', '/support']);
const AUTH_MODAL_PATHS = new Set([
  '/login',
  '/register',
  '/forgot-password/step-1',
  '/forgot-password/step-2',
  '/forgot-password/step-3',
  '/reset-password',
  '/verify-email',
]);

export function PublicLayout() {
  const { isAuthenticated } = useAuthStore();
  const location = useLocation();
  const currentRouteKey = `${location.pathname}${location.hash}`;
  const [menuRouteKey, setMenuRouteKey] = useState<string | null>(null);
  const [observedSection, setObservedSection] = useState<string | null>(null);
  const isMenuOpen = menuRouteKey === currentRouteKey;
  const activeSectionId = location.pathname === '/' ? observedSection : null;
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement>(null);
  const prevPathnameRef = useRef(location.pathname);

  useEffect(() => {
    const prevPath = prevPathnameRef.current;
    prevPathnameRef.current = location.pathname;

    if (location.hash) {
      const id = location.hash.slice(1);
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const frame = requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      });
      return () => cancelAnimationFrame(frame);
    }

    const closingAuthOverlayOntoLanding =
      location.pathname === '/' && AUTH_MODAL_PATHS.has(prevPath);

    if (
      PAGE_SCROLL_ROUTES.has(location.pathname) &&
      prevPath !== location.pathname &&
      !closingAuthOverlayOntoLanding
    ) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (location.pathname !== '/') return;
    const ids = ['xem-truoc', 'tinh-nang', 'diem-den'];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const visibleIds = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visibleIds.add(entry.target.id);
          else visibleIds.delete(entry.target.id);
        }
        const nextActive = ids.find((id) => visibleIds.has(id)) ?? null;
        setObservedSection(nextActive);
      },
      { rootMargin: '-25% 0px -55% 0px' }
    );

    elements.forEach((el) => observer.observe(el));
    return () => {
      visibleIds.clear();
      observer.disconnect();
    };
  }, [location.pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;
    firstMobileLinkRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuRouteKey(null);
        menuButtonRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMenuRouteKey(null);
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMenuRouteKey(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('focusin', onFocusIn);
    };
  }, [isMenuOpen]);

  const handleNavLinkClick = (to: string) => {
    setMenuRouteKey(null);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';

    if (to === '/' && location.pathname === '/') {
      setObservedSection(null);
      window.scrollTo({ top: 0, behavior });
      return;
    }

    if (to.startsWith('/#') && location.pathname === '/') {
      const targetHash = to.slice(1);
      setObservedSection(to.slice(2));
      if (location.hash === targetHash) {
        document.getElementById(targetHash.slice(1))?.scrollIntoView({ behavior });
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col text-slate-900">
      {/* Sticky Header */}
      <header ref={headerRef} className="sticky top-0 z-40 w-full bg-white/85 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-1.5 sm:gap-3">
          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuRouteKey((prev) => (prev === currentRouteKey ? null : currentRouteKey))}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={isMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
              className="md:hidden min-h-[44px] min-w-[44px] grid place-items-center rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marketing-accent"
            >
              {isMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>

            <Link
              to="/"
              aria-label="ViGo — Trang chủ"
              onClick={() => handleNavLinkClick('/')}
              className="min-h-[44px] flex items-center gap-2 shrink-0 group rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marketing-accent focus-visible:ring-offset-2"
            >
              <AquaLogo className="h-6 sm:h-9 aspect-[779/248] transition-transform group-hover:scale-105" />
            </Link>
          </div>

          <nav aria-label="Điều hướng trang chủ" className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isHashRoute = item.to.includes('#');
              const isCurrentPage = !isHashRoute && location.pathname === item.to;
              const isActiveSection =
                isHashRoute && location.pathname === '/' && activeSectionId === item.to.slice(2);
              const isActive = isCurrentPage || isActiveSection;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isCurrentPage ? 'page' : isActiveSection ? 'location' : undefined}
                  onClick={() => handleNavLinkClick(item.to)}
                  className={cn(headerNavLinkClass, isActive && 'text-marketing-accent')}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {isAuthenticated ? (
              <Link
                to="/home"
                className={cn(marketingCtaLinkClass, 'min-h-[44px] px-4 sm:px-5 text-xs sm:text-sm whitespace-nowrap shadow-sm')}
              >
                Vào ứng dụng
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  state={{ returnTo: `${location.pathname}${location.search}${location.hash}` }}
                  className="text-xs sm:text-sm font-bold text-slate-900 hover:text-marketing-accent transition-colors px-2 sm:px-3 min-h-[44px] inline-flex items-center whitespace-nowrap rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marketing-accent focus-visible:ring-offset-2"
                >
                  Đăng nhập
                </Link>

                <Link
                  to="/register"
                  state={{ returnTo: `${location.pathname}${location.search}${location.hash}` }}
                  className={cn(marketingCtaLinkClass, 'min-h-[44px] px-3 sm:px-5 text-xs sm:text-sm whitespace-nowrap shadow-sm')}
                >
                  <span className="sm:hidden">Đăng ký</span>
                  <span className="hidden sm:inline">Đăng ký miễn phí</span>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile Drawer (overlay so it never shifts main content) */}
        {isMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Điều hướng di động"
            className="md:hidden absolute inset-x-0 top-full border-t border-slate-200 bg-white px-4 py-3 space-y-1 shadow-lg"
          >
            {NAV_ITEMS.map((item, idx) => {
              const isHashRoute = item.to.includes('#');
              const isCurrentPage = !isHashRoute && location.pathname === item.to;
              const isActiveSection =
                isHashRoute && location.pathname === '/' && activeSectionId === item.to.slice(2);
              const isActive = isCurrentPage || isActiveSection;
              return (
                <Link
                  key={item.to}
                  ref={idx === 0 ? firstMobileLinkRef : undefined}
                  to={item.to}
                  aria-current={isCurrentPage ? 'page' : isActiveSection ? 'location' : undefined}
                  onClick={() => handleNavLinkClick(item.to)}
                  className={cn(mobileNavLinkClass, isActive && 'text-marketing-accent')}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>

      {/* Public Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white pt-12 pb-[max(3rem,env(safe-area-inset-bottom))] text-slate-600 text-xs sm:text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-8 text-left">
          <div className="space-y-3 col-span-2 md:col-span-1">
            <Link
              to="/"
              aria-label="ViGo — Trang chủ"
              onClick={() => handleNavLinkClick('/')}
              className="inline-flex min-h-[44px] items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marketing-accent focus-visible:ring-offset-2"
            >
              <AquaLogo className="h-8 aspect-[779/248]" />
            </Link>
            <p className="text-xs text-slate-600 leading-relaxed">
              Nơi hội bạn cùng lưu lại lịch trình, bỏ phiếu chọn quán ngon và chia đều chi phí nhẹ nhàng sau mỗi chuyến đi.
            </p>
          </div>

          <div className="space-y-1">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Khám phá</h2>
            <ul className="text-xs text-slate-600">
              <li>
                <Link to="/#xem-truoc" onClick={() => handleNavLinkClick('/#xem-truoc')} className={footerLinkClass}>
                  Xem thử bảng lịch trình
                </Link>
              </li>
              <li>
                <Link to="/#diem-den" onClick={() => handleNavLinkClick('/#diem-den')} className={footerLinkClass}>
                  Lịch trình mẫu
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-1">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Tính năng</h2>
            <ul className="text-xs text-slate-600">
              <li>
                <Link to="/#tinh-nang" onClick={() => handleNavLinkClick('/#tinh-nang')} className={footerLinkClass}>
                  Bình chọn &amp; lịch trình
                </Link>
              </li>
              <li>
                <Link to="/#so-sanh" onClick={() => handleNavLinkClick('/#so-sanh')} className={footerLinkClass}>
                  So sánh cách lên lịch
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-1">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Hỗ trợ &amp; Pháp lý</h2>
            <ul className="text-xs text-slate-600">
              <li>
                <Link to="/terms" className={footerLinkClass}>
                  Điều khoản dịch vụ
                </Link>
              </li>
              <li>
                <Link to="/privacy" className={footerLinkClass}>
                  Chính sách bảo mật
                </Link>
              </li>
              <li>
                <Link to="/support" className={footerLinkClass}>
                  Hỗ trợ khách hàng
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-600 gap-2">
          <div>© 2026 ViGo. Cùng hội bạn lên lịch mỗi chuyến đi.</div>
          <div>Lịch trình • Bình chọn • Bản đồ theo ngày • Chia tiền nhóm</div>
        </div>
      </footer>
    </div>
  );
}
