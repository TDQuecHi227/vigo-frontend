import { useState } from 'react';
import { Bell, CircleAlert } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { useUnreadNotifications } from '../hooks/useNotifications';
import { unreadBadge } from '../utils/notificationPresentation';
import { NotificationInbox } from './NotificationInbox';

export function NotificationBell() {
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id);
  const unread = useUnreadNotifications();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);

  if (!authenticated || !userId) return null;
  const count = unread.isError ? undefined : unread.data?.count;
  const label = unread.isError ? 'Thông báo, chưa tải được số chưa đọc'
    : count == null ? 'Thông báo, đang tải số chưa đọc'
      : count > 0 ? `Thông báo, ${count} chưa đọc` : 'Thông báo, không có thông báo chưa đọc';

  return (
    <>
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setPage(0);
          setOpen(true);
        }}
        className={`relative inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border-default transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${open ? 'bg-secondary-soft text-ink-primary' : 'bg-white text-ink-secondary hover:bg-surface hover:text-ink-primary'}`}
      >
        <Bell size={19} aria-hidden="true" />
        {count != null && count > 0 && <span aria-hidden="true" className="absolute -right-1 -top-1 min-w-5 rounded-full border-2 border-white bg-primary px-1 text-center text-[11px] font-bold leading-4 text-ink-primary">{unreadBadge(count)}</span>}
        {unread.isError && <CircleAlert aria-hidden="true" size={13} className="absolute right-0 top-0 rounded-full bg-white text-error" />}
      </button>

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        maxWidth="lg"
        title="Thông báo"
        className="overflow-y-auto"
      >
        {open && (
          <NotificationInbox
            key={userId}
            page={page}
            onPageChange={setPage}
            inModal
          />
        )}
      </Modal>
    </>
  );
}
