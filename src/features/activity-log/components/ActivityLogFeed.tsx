import { useRef } from 'react';
import { ChevronLeft, ChevronRight, History, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/features/auth/stores/authStore';
import type { TripMemberResponse } from '@/features/trip/types/trip.types';
import { useActivityLogs } from '../hooks/useActivityLogs';
import { ActivityLogError } from './ActivityLogError';
import { ActivityLogTimeline } from './ActivityLogTimeline';

export function ActivityLogFeed({ tripId, page, onPageChange, members }: {
  tripId: string; page: number; onPageChange: (page: number) => void; members: TripMemberResponse[];
}) {
  const userId = useAuthStore((state) => state.user?.id);
  const query = useActivityLogs(tripId, page);
  const heading = useRef<HTMLHeadingElement>(null);
  const metadata = query.isError ? undefined : query.data?.page;
  function changePage(next: number) {
    onPageChange(next);
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: 'nearest' });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 ref={heading} tabIndex={-1} className="text-sm font-bold text-ink-primary focus:outline-none" aria-live="polite">
          {query.isPending ? 'Đang tải nhật ký…' : query.isError ? 'Chưa tải được nhật ký' : `${metadata?.totalElements || 0} thay đổi được ghi lại`}
        </h3>
        <Button variant="secondary" size="sm" className="min-h-10" disabled={query.isFetching}
          onClick={() => void query.refetch()} leftIcon={<RefreshCw size={14} className={query.isFetching ? 'animate-spin' : ''} />}>
          Làm mới
        </Button>
      </div>

      <div aria-busy={query.isFetching}>
        {query.isPending ? (
          <div role="status" className="space-y-4">
            <span className="sr-only">Đang tải lịch sử thay đổi</span>
            {[0, 1, 2].map((id) => (
              <div key={id} aria-hidden="true" className="flex animate-pulse gap-3"><div className="size-10 shrink-0 rounded-xl bg-secondary-soft" /><div className="h-28 flex-1 rounded-xl bg-surface" /></div>
            ))}
          </div>
        ) : query.isError ? (
          <ActivityLogError error={query.error} retrying={query.isFetching} onRetry={() => void query.refetch()} />
        ) : query.data.content.length ? (
          <ActivityLogTimeline logs={query.data.content} userId={userId} members={members} />
        ) : (
          <div className="rounded-2xl border border-dashed border-border-default bg-surface/50 px-5 py-10 text-center">
            <History size={30} className="mx-auto text-ink-primary" aria-hidden="true" />
            <h3 className="mt-4 text-base font-bold text-ink-primary">{page > 0 ? 'Trang này không còn nhật ký' : 'Chưa có thay đổi nào được ghi lại'}</h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-ink-secondary">
              {page > 0 ? 'Nhật ký có thể đã thay đổi. Về trang đầu để xem các cập nhật mới nhất.' : 'Các thay đổi về lịch trình, thảo luận, bình chọn, thành viên và chi phí sẽ xuất hiện tại đây khi được ghi nhận.'}
            </p>
            {page > 0 && <Button variant="secondary" size="sm" className="mt-4" onClick={() => changePage(0)}>Về trang đầu</Button>}
          </div>
        )}
      </div>

      {(page > 0 || (metadata?.totalPages || 0) > 1) && (
        <nav aria-label="Phân trang nhật ký" className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default pt-4">
          <Button variant="secondary" size="sm" className="min-h-10" disabled={page <= 0 || query.isFetching}
            onClick={() => changePage(page - 1)} leftIcon={<ChevronLeft size={15} />}>Trang trước</Button>
          <span role="status" className="text-xs text-ink-secondary">Trang {page + 1}{metadata && metadata.totalPages >= page + 1 ? ` / ${metadata.totalPages}` : ''}</span>
          <Button variant="secondary" size="sm" className="min-h-10" disabled={!metadata || page + 1 >= metadata.totalPages || query.isFetching}
            onClick={() => changePage(page + 1)} rightIcon={<ChevronRight size={15} />}>Trang sau</Button>
        </nav>
      )}
      <p className="text-[11px] leading-5 text-ink-secondary">Các thay đổi mới nhất hiển thị trước. Nhật ký tự cập nhật khi đang mở; bạn cũng có thể chọn “Làm mới”.</p>
    </div>
  );
}
