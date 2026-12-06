import { Bell, CircleAlert } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { useUnreadNotifications } from '../hooks/useNotifications';
import { unreadBadge } from '../utils/notificationPresentation';

export function NotificationBell() {
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id);
  const unread = useUnreadNotifications();
  if (!authenticated || !userId) return null;
  const count = unread.isError ? undefined : unread.data?.count;
  const label = unread.isError ? 'Thông báo, chưa tải được số chưa đọc'
    : count == null ? 'Thông báo, đang tải số chưa đọc'
      : count > 0 ? `Thông báo, ${count} chưa đọc` : 'Thông báo, không có thông báo chưa đọc';

  return (
    <NavLink to="/notifications" aria-label={label} title={label} className={({ isActive }) => `relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border-warm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-teal ${isActive ? 'bg-aqua-mist text-deep-teal' : 'bg-white text-coastal-slate hover:bg-aqua-foam hover:text-deep-teal'}`}>
      <Bell size={19} aria-hidden="true" />
      {count != null && count > 0 && <span aria-hidden="true" className="absolute -right-1 -top-1 min-w-5 rounded-full border-2 border-white bg-soft-coral px-1 text-center text-[10px] font-bold leading-4 text-ink">{unreadBadge(count)}</span>}
      {unread.isError && <CircleAlert aria-hidden="true" size={13} className="absolute right-0 top-0 rounded-full bg-white text-status-danger" />}
    </NavLink>
  );
}
