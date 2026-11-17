import { useId, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { QueryError } from '@/components/feedback/QueryState';
import type { ItineraryItemResponse } from '@/features/trip/types/trip.types';
import { TRIP_KEYS } from '@/features/trip/hooks/useTrips';
import { httpStatus } from '@/lib/apiError';
import { itineraryApi } from '../api/itineraryApi';
import { itineraryKey } from '../hooks/useItinerary';
import type { ItineraryDay, ActivityInput } from '../types/planner.types';

export function ActivityDialog({ tripId, day, item, onClose }: { tripId: string; day: ItineraryDay; item?: ItineraryItemResponse; onClose: () => void }) {
  const id = useId();
  const client = useQueryClient();
  const [snapshot, setSnapshot] = useState(item);
  const [fields, setFields] = useState<ActivityInput>({ title: item?.title || '', startTime: item?.startTime || '08:00', endTime: item?.endTime || '09:00', note: item?.note || '' });
  const [reloadError, setReloadError] = useState<unknown>(null);
  const [reloading, setReloading] = useState(false);
  const save = useMutation({ mutationFn: () => snapshot ? itineraryApi.update(tripId, snapshot.id, { ...fields, expectedVersion: snapshot.version }) : itineraryApi.create(tripId, day.id, fields),
    onSuccess: async () => { await Promise.all([client.invalidateQueries({ queryKey: itineraryKey(tripId) }), client.invalidateQueries({ queryKey: TRIP_KEYS.detail(tripId) })]); onClose(); },
  });
  const conflict = httpStatus(save.error) === 409;
  async function reload() {
    setReloading(true); setReloadError(null);
    try {
      const latest = await itineraryApi.get(tripId); client.setQueryData(itineraryKey(tripId), latest);
      const fresh = latest.days.flatMap((value) => value.items).find((value) => value.id === item?.id);
      if (item && !fresh) throw new Error('Hoạt động đã bị xóa. Đóng cửa sổ để tải lịch trình mới.');
      if (fresh) { setSnapshot(fresh); setFields({ title: fresh.title, startTime: fresh.startTime || '', endTime: fresh.endTime || '', note: fresh.note || '' }); }
      save.reset();
    } catch (error) { setReloadError(error); } finally { setReloading(false); }
  }
  function submit(event: FormEvent) { event.preventDefault(); if (!conflict) save.mutate(); }
  return <Modal title={item ? 'Chỉnh sửa hoạt động' : 'Thêm hoạt động'} labelledBy={id} onClose={onClose}>
    <h2 id={id} className="sr-only">{item ? 'Chỉnh sửa hoạt động' : 'Thêm hoạt động'}</h2>
    <p className="mb-5 text-xs text-text-secondary">Ngày {day.date} · Giờ Việt Nam</p>
    <form onSubmit={submit} className="space-y-4">
      <fieldset disabled={save.isPending || reloading} className="space-y-4">
        <Input label="Tên hoạt động" required maxLength={200} value={fields.title} onChange={(e) => setFields({ ...fields, title: e.target.value })} placeholder="Ăn sáng, khám phá thành phố…" />
        <div className="grid grid-cols-2 gap-3"><Input label="Bắt đầu" type="time" required value={fields.startTime} onChange={(e) => setFields({ ...fields, startTime: e.target.value })} /><Input label="Kết thúc" type="time" required value={fields.endTime} onChange={(e) => setFields({ ...fields, endTime: e.target.value })} /></div>
        <label className="block text-[13px] font-semibold">Ghi chú<textarea className="planner-field mt-2 min-h-24" maxLength={2000} value={fields.note} onChange={(e) => setFields({ ...fields, note: e.target.value })} /></label>
      </fieldset>
      {save.isError && <QueryError error={save.error} />}{reloadError !== null && <QueryError error={reloadError} />}
      {conflict && <Button onClick={() => void reload()} variant="secondary" isLoading={reloading}>Đọc dữ liệu mới</Button>}
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Hủy</Button><Button type="submit" variant="cta" size="md" isLoading={save.isPending} disabled={conflict || reloading}>Lưu hoạt động</Button></div>
    </form>
  </Modal>;
}
