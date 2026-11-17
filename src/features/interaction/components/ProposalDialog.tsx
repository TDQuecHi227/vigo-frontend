import { useId, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { QueryError } from '@/components/feedback/QueryState';
import type { Place } from '@/features/place/types/place.types';
import type { ItineraryItemResponse } from '@/features/trip/types/trip.types';
import { voteApi } from '../api/voteApi';
import { useVotes, useInteractionMutation } from '../hooks/useInteraction';
import { interactionKeys } from '../api/interactionKeys';
import { httpStatus } from '@/lib/apiError';

export function ProposalDialog({ tripId, item, place, onClose }: { tripId: string; item: ItineraryItemResponse; place: Place; onClose: () => void }) {
  const id = useId();
  const client = useQueryClient();
  const votes = useVotes(tripId, item.id);
  const current = votes.data?.find((vote) => vote.resolutionState === 'PENDING');
  const pending = current?.nextAction === 'VOTING' ? current : undefined;
  const blocked = !pending && (!!current || !!item.placeId || !!votes.data?.some((vote) => vote.resolutionState === 'CONFIRMED'));
  const [expiresAt, setExpiresAt] = useState('');
  const [minimumDeadline] = useState(() => new Date(Date.now() + 60_000).toLocaleString('sv-SE').slice(0, 16).replace(' ', 'T'));
  const mutation = useInteractionMutation(tripId, (body: { placeId: string; expiresAt?: string; expectedVersion?: number }, key) => voteApi.add(tripId, item.id, body, key), onClose);
  const conflict = httpStatus(mutation.error) === 409;
  function submit(event: FormEvent) { event.preventDefault(); if (!conflict && !blocked) mutation.mutate({ placeId: place.id, ...(pending ? { expectedVersion: pending.version } : { expiresAt: new Date(expiresAt).toISOString() }) }); }
  return <Modal title="Đề xuất địa điểm" labelledBy={id} onClose={onClose}>
    <h2 id={id} className="sr-only">Đề xuất địa điểm</h2><p className="mb-5 text-sm leading-6"><strong>{place.place.name}</strong><br /><span className="text-text-secondary">Cho hoạt động: {item.title}</span></p>
    {votes.isError ? <QueryError error={votes.error} retry={() => void votes.refetch()} /> : blocked ? <div className="space-y-4"><p className="text-sm leading-7 text-text-secondary">{current ? 'Cuộc bình chọn đang chờ xử lý kết quả. Trưởng nhóm cần hoàn tất hoặc mở lại theo trạng thái hiện tại trước khi thêm lựa chọn.' : 'Hoạt động đã có kết quả chọn địa điểm. Trưởng nhóm có thể dùng “Chọn lại địa điểm” trong phần thảo luận để mở chu kỳ mới.'}</p><Button variant="secondary" onClick={onClose}>Về thảo luận</Button></div> : <form onSubmit={submit} className="space-y-4">
      {!pending && <label className="block text-xs font-semibold">Thời hạn bình chọn<input type="datetime-local" className="planner-field mt-2" required min={minimumDeadline} value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} /><span className="mt-2 block font-normal text-text-secondary">Thời gian theo múi giờ thiết bị của bạn.</span></label>}
      {mutation.isError && <QueryError error={mutation.error} />}
      {conflict && <Button variant="secondary" size="sm" onClick={async () => { await client.invalidateQueries({ queryKey: interactionKeys.votes(tripId, item.id) }); mutation.reset(); }}>Đọc lại cuộc bình chọn</Button>}
      <Button type="submit" variant="cta" className="w-full" disabled={votes.isPending || conflict} isLoading={mutation.isPending}>{pending ? 'Thêm vào cuộc bình chọn' : 'Gửi đề xuất bình chọn'}</Button>
    </form>}
  </Modal>;
}
