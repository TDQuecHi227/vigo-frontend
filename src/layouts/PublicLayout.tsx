import { useEffect, useRef, useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { marketingCtaLinkClass } from '@/features/marketing/components/marketingStyles';
import { AquaLogo } from '@/components/ui/AquaLogo';
import { cn } from '@/utils/cn';

const NAV_ITEMS = [
  { to: '/#tinh-nang', label: 'Tính năng' },
  { to: '/#cach-hoat-dong', label: 'Cách hoạt động' },
  { to: '/#diem-den', label: 'Lịch trình mẫu' },
  { to: '/#hoi-dap', label: 'Hỏi đáp' },
] as const;

const footerLinkClass =
  'inline-flex items-center min-h-[44px] py-1 hover:text-primary hover:underline rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2';

const headerNavLinkClass =
  'min-h-[44px] px-3 inline-flex items-center text-sm font-semibold text-ink-secondary hover:text-primary hover:bg-primary-soft/70 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2';

const mobileNavLinkClass =
  'min-h-[44px] px-3 flex items-center text-sm font-semibold text-ink-primary hover:bg-surface hover:text-primary rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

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
    const ids = ['tinh-nang', 'cach-hoat-dong', 'diem-den', 'hoi-dap'];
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
    <div className="min-h-screen bg-page flex flex-col text-ink-primary">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink-primary focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg"
      >
        Chuyển đến nội dung chính
      </a>
      {/* Sticky Header */}
      <header ref={headerRef} className="sticky top-0 z-40 w-full bg-card/95 backdrop-blur-md border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-1.5 sm:gap-3">
          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuRouteKey((prev) => (prev === currentRouteKey ? null : currentRouteKey))}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={isMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
              className="md:hidden min-h-[44px] min-w-[44px] grid place-items-center rounded-full text-ink-secondary hover:bg-surface hover:text-ink-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {isMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>

            <Link
              to="/"
              aria-label="ViGo — Trang chủ"
              onClick={() => handleNavLinkClick('/')}
              className="min-h-[44px] flex items-center gap-2 shrink-0 group rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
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
                  className={cn(headerNavLinkClass, isActive && 'text-primary')}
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
                  className="text-xs sm:text-sm font-bold text-ink-primary hover:text-primary transition-colors px-2 sm:px-3 min-h-[44px] inline-flex items-center whitespace-nowrap rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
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
            className="md:hidden absolute inset-x-0 top-full border-t border-border-subtle bg-card px-4 py-3 space-y-1 shadow-lg"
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
                  className={cn(mobileNavLinkClass, isActive && 'text-primary')}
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
      <footer className="border-t border-border-subtle bg-card pt-10 pb-[max(3rem,env(safe-area-inset-bottom))] text-ink-secondary text-xs sm:text-sm overflow-hidden">
        {/* Mini Pre-Footer CTA Bar + Oversized Wordmark (WanderWise signature footer) */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-subtle pb-6">
            <p className="text-sm font-bold text-ink-primary">
              Sẵn sàng cho chuyến đi tiếp theo cùng hội bạn?
            </p>
            <div className="flex items-center gap-3">
              {isAuthenticated ? (
                <Link
                  to="/home"
                  className={cn(marketingCtaLinkClass, 'min-h-[44px] px-5 text-xs sm:text-sm')}
                >
                  Vào bảng điều khiển
                </Link>
              ) : (
                <Link
                  to="/login"
                  state={{ returnTo: `${location.pathname}${location.search}${location.hash}` }}
                  className={cn(marketingCtaLinkClass, 'min-h-[44px] px-5 text-xs sm:text-sm')}
                >
                  Bắt đầu ngay →
                </Link>
              )}
            </div>
          </div>

          <div className="flex justify-center py-4 sm:py-6">
            <Link
              to="/"
              aria-label="ViGo — Trang chủ"
              onClick={() => handleNavLinkClick('/')}
              className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <AquaLogo className="h-16 sm:h-36 md:h-44 max-w-full w-auto aspect-[779/248]" />
            </Link>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-8 text-left">
          <div className="col-span-2 md:col-span-1">
            <p className="text-xs text-ink-secondary leading-relaxed">
              Nơi hội bạn cùng lưu lại lịch trình, bỏ phiếu chọn quán ngon và chia đều chi phí nhẹ nhàng sau mỗi chuyến đi.
            </p>
          </div>

          <div className="space-y-1">
            <h2 className="text-xs font-bold text-ink-primary uppercase tracking-wider">Khám phá</h2>
            <ul className="text-xs text-ink-secondary">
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
            <h2 className="text-xs font-bold text-ink-primary uppercase tracking-wider">Tính năng</h2>
            <ul className="text-xs text-ink-secondary">
              <li>
                <Link to="/#tinh-nang" onClick={() => handleNavLinkClick('/#tinh-nang')} className={footerLinkClass}>
                  Bình chọn &amp; lịch trình
                </Link>
              </li>
              <li>
                <Link
                  to="/#xem-truoc"
                  onClick={() => handleNavLinkClick('/#xem-truoc')}
                  className={footerLinkClass}
                >
                  Thử bình chọn &amp; chia tiền
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-1">
            <h2 className="text-xs font-bold text-ink-primary uppercase tracking-wider">Hỗ trợ &amp; Pháp lý</h2>
            <ul className="text-xs text-ink-secondary">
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

        <div className="max-w-7xl mx-auto px-4 mt-8 pt-6 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between text-xs text-ink-secondary gap-2">
          <div>© 2026 ViGo. Cùng hội bạn lên lịch mỗi chuyến đi.</div>
          <div>Lịch trình • Bình chọn • Bản đồ theo ngày • Chia tiền nhóm</div>
        </div>
      </footer>
    </div>
  );
}
