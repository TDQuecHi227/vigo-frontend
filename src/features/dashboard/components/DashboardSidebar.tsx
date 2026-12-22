import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { differenceInCalendarDays, endOfDay, parseISO, startOfDay } from 'date-fns';
import {
  Bell,
  BookOpen,
  History,
  Home,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { authApi } from '@/features/auth/api/authApi';
import { isSystemAdmin } from '@/features/auth/types/auth.types';
import { useUnreadNotifications } from '@/features/notifications/hooks/useNotifications';
import { unreadBadge } from '@/features/notifications/utils/notificationPresentation';
import type { TripResponse } from '@/features/trip/types/trip.types';
import { formatDate } from '@/utils/formatters';

const SIDEBAR_COLLAPSED_KEY = 'vigo_dashboard_sidebar_collapsed';

function formatShortDaysCount(startStr?: string, endStr?: string): string {
  if (!startStr) return 'Chuyến đi';
  try {
    const start = parseISO(startStr);
    const end = endStr ? parseISO(endStr) : start;
    const days = Math.max(1, differenceInCalendarDays(end, start) + 1);
    return `${days} ngày`;
  } catch {
    return 'Chuyến đi';
  }
}

export interface DashboardSidebarProps {
  trips: TripResponse[];
  selectedTripId: string | null;
  onSelectTrip: (trip: TripResponse) => void;
  onOpenCreateModal: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export function DashboardSidebar({
  trips,
  onSelectTrip,
  onOpenCreateModal,
  isMobileOpen,
  onCloseMobile,
}: DashboardSidebarProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const unread = useUnreadNotifications();

  const [nowTs] = useState(() => Date.now());
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const unreadCount = !unread.isError ? unread.data?.count ?? 0 : 0;
  const quickTrips = useMemo(() => {
    return trips
      .filter((trip) => {
        if (!trip.endDate) return true;
        try {
          return endOfDay(parseISO(trip.endDate)).getTime() >= nowTs;
        } catch {
          return true;
        }
      })
      .sort((a, b) => {
        const getBucket = (t: TripResponse) => {
          try {
            const start = t.startDate
              ? startOfDay(parseISO(t.startDate)).getTime()
              : Number.POSITIVE_INFINITY;
            const end = t.endDate
              ? endOfDay(parseISO(t.endDate)).getTime()
              : endOfDay(parseISO(t.startDate)).getTime();
            return {
              isOngoing: nowTs >= start && nowTs <= end,
              start,
            };
          } catch {
            return { isOngoing: false, start: Number.POSITIVE_INFINITY };
          }
        };
        const ba = getBucket(a);
        const bb = getBucket(b);
        if (ba.isOngoing !== bb.isOngoing) return ba.isOngoing ? -1 : 1;
        return ba.start - bb.start;
      });
  }, [trips, nowTs]);

  useEffect(() => {
    if (!isMobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const handleLogout = () => {
    onCloseMobile();
    void authApi.logout().catch(() => undefined);
    logout();
    toast.success('Đã đăng xuất thành công!');
    navigate('/');
  };

  return (
    <>
      {isMobileOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-ink-primary/45 backdrop-blur-2xs lg:hidden"
        />
      )}

      <aside
        aria-label="Thanh điều hướng chính"
        className={`fixed inset-y-0 left-0 z-50 w-[220px] shrink-0 bg-surface border-r border-border-subtle py-5 flex flex-col gap-5 overflow-y-auto transition-[width,padding,transform] duration-200 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0 ${
          isCollapsed ? 'lg:w-[68px] lg:px-2.5 px-3' : 'px-3'
        } ${
          isMobileOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full'
        }`}
      >
        {/* User Profile Header + Collapse Toggle */}
        <div
          className={`flex items-center gap-2 px-1 ${
            isCollapsed ? 'lg:flex-col lg:items-center lg:gap-3 lg:px-0' : 'justify-between'
          }`}
        >
          <Link
            to="/profile"
            onClick={onCloseMobile}
            title={isCollapsed ? user?.displayName || 'Hồ sơ cá nhân' : undefined}
            className={`flex min-w-0 items-center gap-2.5 rounded-xl p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isCollapsed ? 'lg:justify-center lg:p-0' : ''
            }`}
          >
            <Avatar
              src={user?.avatarUrl}
              name={user?.displayName || 'Bạn'}
              size="md"
              presence="online"
            />
            <div className={`min-w-0 text-left ${isCollapsed ? 'lg:hidden' : ''}`}>
              <div className="truncate text-sm font-bold text-ink-primary">
                {user?.displayName || 'Thành viên'}
              </div>
              <div className="truncate text-xs text-ink-secondary">Thành viên ViGo</div>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleToggleCollapse}
            aria-label={isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
            title={isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
            className="hidden lg:inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-card text-ink-secondary hover:border-border-default hover:text-ink-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {isCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Đóng menu điều hướng"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-card text-ink-secondary hover:border-border-default hover:text-ink-primary lg:hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Single Primary CTA */}
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenCreateModal();
          }}
          aria-label="Tạo chuyến đi mới"
          title={isCollapsed ? 'Tạo chuyến đi mới' : undefined}
          className={`inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary hover:bg-primary-hover active:bg-primary-active active:scale-[0.98] text-sm font-bold text-white shadow-xs transition-[transform,background-color] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
            isCollapsed ? 'lg:size-11 lg:mx-auto lg:px-0 w-full px-4' : 'w-full px-4'
          }`}
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className={isCollapsed ? 'lg:hidden' : ''}>Tạo chuyến đi mới</span>
        </button>

        {/* Trips Quick-Switcher (hidden in icon-rail mode on desktop) */}
        <div className={`space-y-2 ${isCollapsed ? 'lg:hidden' : ''}`}>
          <div className="px-2 text-xs font-semibold text-ink-secondary">
            Chuyến đi của bạn
          </div>

          <div className="max-h-[232px] overflow-y-auto vigo-thin-scrollbar rounded-2xl border border-border-subtle bg-card p-1.5 shadow-sm space-y-0.5">
            {quickTrips.length > 0 ? (
              quickTrips.map((trip) => {
                const daysText = formatShortDaysCount(trip.startDate, trip.endDate);
                const dateText = formatDate(trip.startDate);
                const meta = dateText ? `${daysText} · ${dateText}` : daysText;

                return (
                  <Link
                    key={trip.id}
                    to={`/trips/${trip.id}`}
                    onClick={() => {
                      onSelectTrip(trip);
                      onCloseMobile();
                    }}
                    className="group flex items-center rounded-xl px-3 py-2 text-left transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold text-ink-primary">
                        {trip.name}
                      </span>
                      <span className="block truncate text-[11px] text-ink-secondary">
                        {meta}
                      </span>
                    </span>
                  </Link>
                );
              })
            ) : (
              <p className="px-2.5 py-3 text-xs text-ink-secondary text-center">
                Chưa có chuyến đi nào
              </p>
            )}
          </div>
        </div>

        {/* Navigation Links: Tổng quan & Khám phá */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className={`px-2 text-xs font-semibold text-ink-secondary ${isCollapsed ? 'lg:hidden' : ''}`}>
              Tổng quan
            </div>
            <nav aria-label="Tổng quan" className="flex flex-col gap-1">
              <NavLink
                to="/home"
                onClick={onCloseMobile}
                title={isCollapsed ? 'Trang chủ' : undefined}
                aria-label="Trang chủ"
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isCollapsed ? 'lg:justify-center lg:px-0 lg:size-10 lg:mx-auto px-3' : 'px-3'
                  } ${
                    isActive
                      ? 'bg-card text-ink-primary shadow-2xs border border-border-subtle'
                      : 'text-ink-secondary hover:bg-card/60 hover:text-ink-primary'
                  }`
                }
              >
                <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className={isCollapsed ? 'lg:hidden' : ''}>Trang chủ</span>
              </NavLink>

              <NavLink
                to="/trip-history"
                onClick={onCloseMobile}
                title={isCollapsed ? 'Lịch sử chuyến đi' : undefined}
                aria-label="Lịch sử chuyến đi"
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isCollapsed ? 'lg:justify-center lg:px-0 lg:size-10 lg:mx-auto px-3' : 'px-3'
                  } ${
                    isActive
                      ? 'bg-card text-ink-primary shadow-2xs border border-border-subtle'
                      : 'text-ink-secondary hover:bg-card/60 hover:text-ink-primary'
                  }`
                }
              >
                <History className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className={isCollapsed ? 'lg:hidden' : ''}>Lịch sử chuyến đi</span>
              </NavLink>

              <NavLink
                to="/notifications"
                onClick={onCloseMobile}
                title={isCollapsed ? `Thông báo${unreadCount > 0 ? ` (${unreadCount})` : ''}` : undefined}
                aria-label="Thông báo"
                className={({ isActive }) =>
                  `relative flex items-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isCollapsed ? 'lg:justify-center lg:px-0 lg:size-10 lg:mx-auto px-3 justify-between' : 'justify-between px-3'
                  } ${
                    isActive
                      ? 'bg-card text-ink-primary shadow-2xs border border-border-subtle'
                      : 'text-ink-secondary hover:bg-card/60 hover:text-ink-primary'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className={isCollapsed ? 'lg:hidden' : ''}>Thông báo</span>
                </span>
                {unreadCount > 0 && (
                  <>
                    <span
                      aria-hidden="true"
                      className={`hidden ${isCollapsed ? 'lg:block' : ''} absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary`}
                    />
                    <span
                      className={`rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-bold text-primary tabular-nums ${
                        isCollapsed ? 'lg:hidden' : ''
                      }`}
                    >
                      {unreadBadge(unreadCount)}
                    </span>
                  </>
                )}
              </NavLink>
            </nav>
          </div>

          <div className="space-y-1.5">
            <div className={`px-2 text-xs font-semibold text-ink-secondary ${isCollapsed ? 'lg:hidden' : ''}`}>
              Khám phá
            </div>
            <nav aria-label="Khám phá" className="flex flex-col gap-1">
              <NavLink
                to="/templates"
                onClick={onCloseMobile}
                title={isCollapsed ? 'Lịch trình mẫu' : undefined}
                aria-label="Lịch trình mẫu"
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isCollapsed ? 'lg:justify-center lg:px-0 lg:size-10 lg:mx-auto px-3' : 'px-3'
                  } ${
                    isActive
                      ? 'bg-card text-ink-primary shadow-2xs border border-border-subtle'
                      : 'text-ink-secondary hover:bg-card/60 hover:text-ink-primary'
                  }`
                }
              >
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className={isCollapsed ? 'lg:hidden' : ''}>Lịch trình mẫu</span>
              </NavLink>
            </nav>
          </div>

          {isSystemAdmin(user) && (
            <div className="space-y-1.5">
              <div className={`px-2 text-xs font-semibold text-ink-secondary ${isCollapsed ? 'lg:hidden' : ''}`}>
                Quản trị
              </div>
              <nav aria-label="Quản trị hệ thống" className="flex flex-col gap-1">
                <NavLink
                  to="/admin"
                  onClick={onCloseMobile}
                  title={isCollapsed ? 'Khu vực Admin' : undefined}
                  aria-label="Khu vực Admin"
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-xl py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      isCollapsed ? 'lg:justify-center lg:px-0 lg:size-10 lg:mx-auto px-3' : 'px-3'
                    } ${
                      isActive
                        ? 'bg-card text-ink-primary shadow-2xs border border-border-subtle'
                        : 'text-ink-secondary hover:bg-card/60 hover:text-ink-primary'
                    }`
                  }
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className={isCollapsed ? 'lg:hidden' : ''}>Khu vực Admin</span>
                </NavLink>
              </nav>
            </div>
          )}
        </div>

        {/* Footer Logout */}
        <div className="mt-auto pt-3 border-t border-border-subtle">
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Đăng xuất"
            title={isCollapsed ? 'Đăng xuất' : undefined}
            className={`flex items-center gap-2.5 rounded-xl py-2.5 text-sm font-semibold text-error hover:bg-error-bg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isCollapsed ? 'lg:justify-center lg:px-0 lg:size-10 lg:mx-auto w-full px-3' : 'w-full px-3'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className={isCollapsed ? 'lg:hidden' : ''}>Đăng xuất</span>
          </button>
        </div>
      </aside>
    </>
  );
}
