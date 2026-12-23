import { useRef } from 'react';
import { Bell, CheckCheck, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { notificationKeys, useNotificationActions, useNotificationList, useUnreadNotifications } from '../hooks/useNotifications';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { notificationErrorMessage } from '../utils/notificationPresentation';
import { NotificationError } from './NotificationError';
import { NotificationRow } from './NotificationRow';

export function NotificationInbox({
  page,
  onPageChange,
  inModal = false,
}: {
  page: number;
  onPageChange: (page: number) => void;
  inModal?: boolean;
}) {
  const userId = useAuthStore((state) => state.user?.id || '');
  const inbox = useNotificationList(page);
  const unread = useUnreadNotifications();
  const actions = useNotificationActions();
  const client = useQueryClient();
  const title = useRef<HTMLHeadingElement>(null);
  const refreshing = inbox.isFetching || unread.isFetching;
  const total = inbox.isError ? undefined : inbox.data?.page;
  const unreadCount = unread.isError ? undefined : unread.data?.count;

  function refresh() { void client.invalidateQueries({ queryKey: notificationKeys.user(userId) }); }
  function markRead(id: string) {
    if (actions.busy) return;
    actions.mutate({ kind: 'one', id }, { onError: (error) => toast.error(notificationErrorMessage(error)) });
  }
  function markAllRead() {
    if (actions.busy) return;
    actions.mutate({ kind: 'all' }, {
      onSuccess: (result) => {
        if ('updatedCount' in result) toast.success(`Đã đánh dấu ${result.updatedCount} thông báo là đã đọc.`);
      },
      onError: (error) => toast.error(notificationErrorMessage(error)),
    });
  }
  function changePage(next: number) { onPageChange(next); title.current?.focus(); }

  return (
    <section
      className={inModal ? 'w-full space-y-4' : 'mx-auto w-full max-w-4xl space-y-6 pb-10'}
      aria-labelledby={inModal ? undefined : 'notifications-heading'}
    >
      <div className={inModal ? 'flex flex-wrap items-center justify-between gap-3' : 'flex flex-wrap items-start justify-between gap-4'}>
        <div>
          {!inModal && (
            <>
              <p className="text-xs font-bold uppercase tracking-wider text-ink-primary">Cập nhật từ các chuyến đi</p>
              <h1 ref={title} id="notifications-heading" tabIndex={-1} className="mt-2 text-3xl font-bold tracking-tight text-ink-primary focus:outline-none">Thông báo</h1>
            </>
          )}
          <p aria-live="polite" className={inModal ? 'text-sm leading-6 text-ink-secondary' : 'mt-2 text-sm leading-6 text-ink-secondary'}>
            {unreadCount == null ? 'Theo dõi lịch trình, thảo luận và chi phí của nhóm.'
              : unreadCount > 0 ? `Bạn có ${unreadCount} thông báo chưa đọc.` : 'Bạn đã đọc hết thông báo hiện tại.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" className={inModal ? 'min-h-9' : 'min-h-11'} disabled={refreshing || actions.busy}
            onClick={refresh} leftIcon={<RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />}>
            Làm mới
          </Button>
          <Button size="sm" className={inModal ? 'min-h-9' : 'min-h-11'}
            disabled={unreadCount == null || unreadCount === 0 || actions.busy || inbox.isPending || inbox.isError}
            isLoading={actions.isPending && actions.variables?.kind === 'all'}
            leftIcon={<CheckCheck size={15} />} onClick={markAllRead}>
            Đọc tất cả
          </Button>
        </div>
      </div>

      {unread.isError && <NotificationError error={unread.error} onRetry={() => void unread.refetch()} retrying={unread.isFetching} />}
      {actions.isError && <NotificationError error={actions.error} />}

      <div className="overflow-hidden rounded-2xl border border-border-default bg-white shadow-sm" aria-busy={inbox.isFetching}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default px-4 py-4 sm:px-6">
          <h2 className="text-sm font-bold text-ink-primary">Hộp thư của bạn</h2>
          <span className="text-xs text-ink-secondary">{total ? `${total.totalElements} thông báo` : inbox.isPending ? 'Đang tải…' : 'Chưa tải được hộp thư'}</span>
        </div>
        {inbox.isPending ? (
          <div role="status" className="space-y-4 p-6">
            <span className="sr-only">Đang tải thông báo</span>
            {[0, 1, 2].map((id) => (
              <div key={id} aria-hidden="true" className="flex animate-pulse gap-3">
                <div className="size-10 rounded-xl bg-secondary-soft" />
                <div className="flex-1 space-y-3"><div className="h-3 w-1/3 rounded bg-secondary-soft" /><div className="h-4 w-4/5 rounded bg-surface" /><div className="h-3 w-1/2 rounded bg-surface" /></div>
              </div>
            ))}
          </div>
        ) : inbox.isError ? (
          <div className="p-4 sm:p-6"><NotificationError error={inbox.error} onRetry={() => void inbox.refetch()} retrying={inbox.isFetching} /></div>
        ) : inbox.data.content.length ? (
          <ul aria-label="Danh sách thông báo">
            {inbox.data.content.map((notification) => (
              <NotificationRow key={notification.id} notification={notification} busy={actions.busy}
                marking={actions.isPending && actions.variables?.kind === 'one' && actions.variables.id === notification.id}
                onMarkRead={markRead} />
            ))}
          </ul>
        ) : (
          <div className="px-6 py-16 text-center">
            <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-secondary-soft text-ink-primary"><Bell size={28} /></span>
            <h2 className="mt-5 text-lg font-bold text-ink-primary">{page > 0 ? 'Trang này không còn thông báo' : 'Chưa có thông báo nào'}</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-ink-secondary">
              {page > 0 ? 'Hộp thư có thể đã thay đổi. Quay lại trang đầu để xem cập nhật mới nhất.'
                : 'Khi thành viên khác cập nhật chuyến đi, bình chọn hoặc thảo luận, bạn sẽ thấy thông báo tại đây.'}
            </p>
            {page > 0 && <Button size="sm" variant="secondary" className="mt-5" onClick={() => changePage(0)}>Về trang đầu</Button>}
          </div>
        )}
      </div>

      {(page > 0 || (total?.totalPages || 0) > 1) && (
        <nav aria-label="Phân trang thông báo" className="flex flex-wrap items-center justify-between gap-3">
          <Button size="sm" variant="secondary" className="min-h-11" disabled={page <= 0 || inbox.isFetching || actions.busy}
            onClick={() => changePage(page - 1)} leftIcon={<ChevronLeft size={16} />}>Trang trước</Button>
          <span role="status" className="text-xs text-ink-secondary">Trang {page + 1}{total && total.totalPages >= page + 1 ? ` / ${total.totalPages}` : ''}</span>
          <Button size="sm" variant="secondary" className="min-h-11" disabled={!total || page + 1 >= total.totalPages || inbox.isFetching || actions.busy}
            onClick={() => changePage(page + 1)} rightIcon={<ChevronRight size={16} />}>Trang sau</Button>
        </nav>
      )}
    </section>
  );
}
