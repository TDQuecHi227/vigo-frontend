import { lazy, Suspense, useState } from 'react';
import { History } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useAuthStore } from '@/features/auth/stores/authStore';
import type { TripMemberResponse } from '@/features/trip/types/trip.types';

const ActivityLogModal = lazy(() => import('./ActivityLogModal'));
interface ActivityLogButtonProps { tripId: string; tripName: string; members: TripMemberResponse[] }

function ActivityLogEntry({ tripId, tripName, members }: ActivityLogButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" size="sm" className="min-h-10" aria-label="Xem nhật ký chuyến đi"
        aria-haspopup="dialog" onClick={() => setOpen(true)} leftIcon={<History size={16} />}>
        Nhật ký
      </Button>
      {open && (
        <Suspense fallback={<Modal title="Nhật ký chuyến đi" onClose={() => setOpen(false)}><p role="status" className="text-sm text-coastal-slate">Đang mở nhật ký…</p></Modal>}>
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
