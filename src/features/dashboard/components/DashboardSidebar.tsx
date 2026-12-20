import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { differenceInCalendarDays, endOfDay, parseISO, startOfDay } from 'date-fns';
import {
  Bell,
  BookOpen,
  History,
  Home,
  LogOut,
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
        className={`fixed inset-y-0 left-0 z-50 w-[220px] shrink-0 bg-surface border-r border-border-subtle px-3 py-5 flex flex-col gap-5 overflow-y-auto transition-transform duration-200 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full'
        }`}
      >
        {/* User Profile Header */}
        <div className="flex items-center justify-between gap-2 px-1">
          <Link
            to="/profile"
            onClick={onCloseMobile}
            className="flex min-w-0 items-center gap-2.5 rounded-xl p-1 transition-colors hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Avatar
              src={user?.avatarUrl}
              name={user?.displayName || 'Bạn'}
              size="md"
              presence="online"
            />
            <div className="min-w-0 text-left">
              <div className="truncate text-sm font-bold text-ink-primary">
                {user?.displayName || 'Thành viên'}
              </div>
              <div className="truncate text-xs text-ink-secondary">Thành viên ViGo</div>
            </div>
          </Link>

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
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary-hover hover:bg-primary-active active:scale-[0.98] px-4 text-sm font-bold text-white shadow-xs transition-[transform,background-color] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Tạo chuyến đi mới</span>
        </button>

        {/* Trips Quick-Switcher */}
        <div className="space-y-2">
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
            <div className="px-2 text-xs font-semibold text-ink-secondary">
              Tổng quan
            </div>
            <nav aria-label="Tổng quan" className="flex flex-col gap-1">
              <NavLink
                to="/home"
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? 'bg-card text-ink-primary shadow-2xs border border-border-subtle'
                      : 'text-ink-secondary hover:bg-card/60 hover:text-ink-primary'
                  }`
                }
              >
                <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Trang chủ</span>
              </NavLink>

              <NavLink
                to="/trip-history"
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? 'bg-card text-ink-primary shadow-2xs border border-border-subtle'
                      : 'text-ink-secondary hover:bg-card/60 hover:text-ink-primary'
                  }`
                }
              >
                <History className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Lịch sử chuyến đi</span>
              </NavLink>

              <NavLink
                to="/notifications"
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? 'bg-card text-ink-primary shadow-2xs border border-border-subtle'
                      : 'text-ink-secondary hover:bg-card/60 hover:text-ink-primary'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Thông báo</span>
                </span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-bold text-primary tabular-nums">
                    {unreadBadge(unreadCount)}
                  </span>
                )}
              </NavLink>
            </nav>
          </div>

          <div className="space-y-1.5">
            <div className="px-2 text-xs font-semibold text-ink-secondary">
              Khám phá
            </div>
            <nav aria-label="Khám phá" className="flex flex-col gap-1">
              <NavLink
                to="/templates"
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? 'bg-card text-ink-primary shadow-2xs border border-border-subtle'
                      : 'text-ink-secondary hover:bg-card/60 hover:text-ink-primary'
                  }`
                }
              >
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Lịch trình mẫu</span>
              </NavLink>
            </nav>
          </div>

          {isSystemAdmin(user) && (
            <div className="space-y-1.5">
              <div className="px-2 text-xs font-semibold text-ink-secondary">
                Quản trị
              </div>
              <nav aria-label="Quản trị hệ thống" className="flex flex-col gap-1">
                <NavLink
                  to="/admin"
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      isActive
                        ? 'bg-card text-ink-primary shadow-2xs border border-border-subtle'
                        : 'text-ink-secondary hover:bg-card/60 hover:text-ink-primary'
                    }`
                  }
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Khu vực Admin</span>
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
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-error hover:bg-error-bg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>
    </>
  );
}
