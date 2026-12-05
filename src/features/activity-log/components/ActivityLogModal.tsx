import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import type { TripMemberResponse } from '@/features/trip/types/trip.types';
import { ActivityLogFeed } from './ActivityLogFeed';

export default function ActivityLogModal({ tripId, tripName, members, onClose }: {
  tripId: string; tripName: string; members: TripMemberResponse[]; onClose: () => void;
}) {
  const [page, setPage] = useState(0);
  return (
    <Modal title="Nhật ký chuyến đi" description={tripName} maxWidth="lg" onClose={onClose}>
      <ActivityLogFeed tripId={tripId} page={page} onPageChange={setPage} members={members} />
    </Modal>
  );
}
