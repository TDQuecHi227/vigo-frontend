import { useId, useState, type FormEvent } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { QueryError } from '@/components/feedback/QueryState';
import { PlaceLabel } from '@/features/place/components/PlaceLabel';
import type { ItineraryItemResponse } from '@/features/trip/types/trip.types';
import type { Vote } from '../types/interaction.types';
import { voteApi, type LifecycleInput } from '../api/voteApi';
import { useInteractionMutation } from '../hooks/useInteraction';
import { confirmableOptions } from '../lib/votePresentation';
import { httpStatus } from '@/lib/apiError';
import { PlaceSearch } from '@/features/place/components/PlaceSearch';
import { useTripById } from '@/features/trip/hooks/useTrips';
export type VoteAction = 'close' | 'cancel' | 'reopen' | 'deadline' | 'confirm' | 'replacement';
const titles = { close: 'Đóng bình chọn', cancel: 'Hủy cuộc bình chọn', reopen: 'Mở lại bình chọn', deadline: 'Sửa thời hạn', confirm: 'Chốt địa điểm', replacement: 'Mở chu kỳ chọn lại' };

export function VoteActionDialog({ vote, item, action, onClose }: { vote: Vote; item: ItineraryItemResponse; action: VoteAction; onClose: () => void }) {
  const id = useId();
  const [snapshot] = useState({ voteVersion: vote.version, itemVersion: item.version });
  const [optionId, setOptionId] = useState('');
  const [placeIds, setPlaceIds] = useState(vote.options.map((option) => option.placeId));
  const [deadline, setDeadline] = useState('');
  const [search, setSearch] = useState(false);
  const trip = useTripById(vote.tripId);
  const mutation = useInteractionMutation(vote.tripId, (input: { action: VoteAction; body: LifecycleInput }, key) => input.action === 'replacement' ? voteApi.replacement(vote.tripId, item.id, input.body, key) : input.action === 'deadline' ? voteApi.deadline(vote.tripId, vote.id, snapshot.voteVersion, input.body.expiresAt!) : voteApi.lifecycle(vote.tripId, vote.id, input.action, input.body, key), onClose);
  const stale = snapshot.voteVersion !== vote.version || snapshot.itemVersion !== item.version || httpStatus(mutation.error) === 409;
  const needsDeadline = ['deadline', 'reopen', 'replacement'].includes(action);
  function submit(event: FormEvent) {
    event.preventDefault(); if (stale) return;
    const body: LifecycleInput = action === 'replacement' ? { placeIds, expectedItemVersion: snapshot.itemVersion } : { expectedVersion: snapshot.voteVersion };
    if (needsDeadline) body.expiresAt = new Date(deadline).toISOString();
    if (action === 'confirm') { body.optionId = optionId; body.expectedItemVersion = snapshot.itemVersion; }
    mutation.mutate({ action, body });
  }
  return <Modal title={titles[action]} labelledBy={id} onClose={onClose}>
    <h2 id={id} className="sr-only">{titles[action]}</h2><p className="mb-4 text-xs leading-6 text-text-secondary">Hoạt động: {item.title}. Thay đổi chỉ được lưu sau khi máy chủ xác nhận.</p>
    <form onSubmit={submit} className="space-y-4">
      {action === 'confirm' && <fieldset className="space-y-2" disabled={mutation.isPending}><legend className="mb-2 text-xs font-semibold">Địa điểm cần chốt</legend>{confirmableOptions(vote).map((option) => <label key={option.id} className="flex cursor-pointer items-start gap-2 rounded-xl border border-border-subtle p-3"><input type="radio" name="confirm-option" required value={option.id} checked={optionId === option.id} onChange={() => setOptionId(option.id)} className="mt-3 accent-brand-primary" /><PlaceLabel placeId={option.placeId} /></label>)}</fieldset>}
      {action === 'replacement' && <fieldset className="space-y-2" disabled={mutation.isPending}>
        <legend className="mb-2 text-xs font-semibold">Địa điểm cho chu kỳ mới</legend>
        {[...new Set([...vote.options.map((option) => option.placeId), ...placeIds])].map((placeId) => <label key={placeId} className="flex gap-2 rounded-xl border border-border-subtle p-3"><input type="checkbox" checked={placeIds.includes(placeId)} onChange={(e) => setPlaceIds(e.target.checked ? [...placeIds, placeId] : placeIds.filter((value) => value !== placeId))} className="mt-3 accent-brand-primary" /><PlaceLabel placeId={placeId} /></label>)}
        <Button size="sm" variant="secondary" onClick={() => setSearch(!search)} aria-expanded={search}>{search ? 'Đóng tìm kiếm' : 'Thêm địa điểm khác'}</Button>
        {search && <PlaceSearch destination={trip.data?.destination || ''} canPropose={!mutation.isPending} onPropose={(place) => { setPlaceIds((current) => [...new Set([...current, place.id])]); setSearch(false); }} />}
      </fieldset>}
      {needsDeadline && <label className="block text-xs font-semibold">Thời hạn mới<input required type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="planner-field mt-2" /><span className="mt-1 block font-normal text-text-secondary">Theo múi giờ thiết bị; thời hạn phải nằm trong tương lai.</span></label>}
      {action === 'cancel' && <p className="rounded-xl bg-surface-muted p-3 text-xs leading-6">Cuộc bình chọn sẽ kết thúc. Địa điểm trong lịch trình chỉ thay đổi khi có thao tác chốt được máy chủ chấp nhận.</p>}
      {mutation.isError && <QueryError error={mutation.error} />}
      {stale && <p role="alert" className="text-xs leading-6 text-brand-primary-dark">Dữ liệu đã thay đổi. Đóng cửa sổ này và kiểm tra bản mới trước khi thực hiện lại.</p>}
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Quay lại</Button><Button type="submit" variant={action === 'cancel' ? 'danger' : 'cta'} size="md" isLoading={mutation.isPending} disabled={stale || (action === 'replacement' && !placeIds.length)}>Xác nhận</Button></div>
    </form>
  </Modal>;
}
