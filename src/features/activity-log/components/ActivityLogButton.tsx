import { lazy, Suspense, useState } from 'react';
import { History } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useAuthStore } from '@/features/auth/stores/authStore';
import type { TripMemberResponse } from '@/features/trip/types/trip.types';

const ActivityLogModal = lazy(() => import('./ActivityLogModal'));
interface ActivityLogButtonProps { tripId: string; tripName: string; members: TripMemberResponse[] }

function ActivityLogEntry({ tripId, tripName, members }: ActivityLogButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="Xem nhật ký chuyến đi"
        title="Nhật ký chuyến đi"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border-default bg-white text-ink-secondary hover:bg-surface hover:text-ink-primary transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <History size={19} aria-hidden="true" />
      </button>
      {open && (
        <Suspense fallback={<Modal title="Nhật ký chuyến đi" onClose={() => setOpen(false)}><p role="status" className="text-sm text-ink-secondary">Đang mở nhật ký…</p></Modal>}>
          <ActivityLogModal tripId={tripId} tripName={tripName} members={members} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}

export function ActivityLogButton(props: ActivityLogButtonProps) {
  const userId = useAuthStore((state) => state.user?.id);
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  if (!userId || !authenticated || !props.tripId) return null;
  // Reset the dialog and its page when switching trip or account.
  return <ActivityLogEntry key={`${props.tripId}:${userId}`} {...props} />;
}
