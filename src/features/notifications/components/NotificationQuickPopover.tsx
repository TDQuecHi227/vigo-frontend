import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CircleAlert } from 'lucide-react';
import { useAuthStore } from '@/features/auth/stores/authStore';
import {
  useNotificationActions,
  useNotificationList,
  useUnreadNotifications,
} from '../hooks/useNotifications';
import {
  notificationErrorMessage,
  notificationLabel,
  notificationTime,
  notificationTripLink,
  unreadBadge,
} from '../utils/notificationPresentation';

export function NotificationQuickPopover() {
  const navigate = useNavigate();
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id);
  const [isOpen, setIsOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const unread = useUnreadNotifications();
  const list = useNotificationList(0, isOpen);
  const actions = useNotificationActions();

  useEffect(() => {
    if (!isOpen) return;

    dialogRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isOpen]);

  if (!authenticated || !userId) return null;

  const count = unread.isError ? undefined : unread.data?.count;
  const label = unread.isError
    ? 'Thông báo, chưa tải được số chưa đọc'
    : count == null
      ? 'Thông báo, đang tải số chưa đọc'
      : count > 0
        ? `Thông báo, ${count} chưa đọc`
        : 'Thông báo, không có thông báo chưa đọc';

  const items = list.data?.content ?? [];

  return (
    <div
      ref={containerRef}
      onBlur={(event) => {
        if (isOpen && !event.currentTarget.contains(event.relatedTarget as Node)) {
          setIsOpen(false);
        }
      }}
      className="relative"
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={label}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title={label}
        className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border-default bg-card text-ink-secondary hover:bg-surface hover:text-ink-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Bell size={19} aria-hidden="true" />
        {count != null && count > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 min-w-5 rounded-full border-2 border-white bg-primary-hover px-1 text-center text-[11px] font-bold leading-4 text-white tabular-nums"
          >
            {unreadBadge(count)}
          </span>
        )}
        {unread.isError && (
          <CircleAlert
            aria-hidden="true"
            size={13}
            className="absolute right-0 top-0 rounded-full bg-card text-error"
          />
        )}
      </button>

      {isOpen && (
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-label="Thông báo gần đây"
          className="absolute right-0 mt-2 w-[min(calc(100vw-2rem),24rem)] rounded-2xl border border-border-default bg-card shadow-xl z-50 overflow-hidden text-left focus:outline-none"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-4 py-3">
            <span className="text-sm font-bold text-ink-primary">Thông báo</span>

            <div className="flex items-center gap-3">
              {count != null && count > 0 && (
                <button
                  type="button"
                  disabled={actions.busy}
                  onClick={() => actions.mutate({ kind: 'all' })}
                  className="text-xs font-semibold text-ink-secondary hover:text-ink-primary disabled:opacity-50 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                >
                  Đọc tất cả
                </button>
              )}

              <Link
                to="/notifications"
                onClick={() => setIsOpen(false)}
                className="text-xs font-bold text-link-blue hover:underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link-blue rounded"
              >
                Xem tất cả
              </Link>
            </div>
          </div>

          {/* Body: Notifications list */}
          <div className="max-h-80 overflow-y-auto divide-y divide-border-subtle">
            {list.isPending ? (
              <div className="space-y-2.5 p-4">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-12 rounded-xl bg-surface animate-pulse" />
                ))}
              </div>
            ) : list.isError ? (
              <div className="p-4 text-center space-y-2">
                <p className="text-xs text-error font-medium">
                  {notificationErrorMessage(list.error)}
                </p>
                <button
                  type="button"
                  onClick={() => void list.refetch()}
                  className="inline-flex min-h-9 items-center justify-center rounded-lg px-3 text-xs font-bold text-primary hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Thử lại
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-ink-secondary">
                Chưa có thông báo nào.
              </div>
            ) : (
              items.map((item) => {
                const target = notificationTripLink(item);
                const isUnread = !item.read;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (isUnread && !actions.busy) {
                        actions.mutate({ kind: 'one', id: item.id });
                      }
                      setIsOpen(false);
                      if (target) {
                        navigate(target);
                      }
                    }}
                    className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-surface cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
                      isUnread ? 'bg-primary-soft/35' : ''
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        isUnread ? 'bg-primary' : 'bg-transparent'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-ink-secondary">
                          {notificationLabel(item.type)}
                        </span>
                        <span className="text-xs text-ink-secondary shrink-0">
                          {notificationTime(item.createdAt)}
                        </span>
                      </div>
                      <p
                        className={`mt-0.5 text-xs leading-relaxed line-clamp-2 ${
                          isUnread ? 'font-semibold text-ink-primary' : 'text-ink-secondary'
                        }`}
                      >
                        {item.message}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
