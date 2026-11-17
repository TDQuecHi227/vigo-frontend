import { useId, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { QueryError } from '@/components/feedback/QueryState';
import { httpStatus } from '@/lib/apiError';
import { itineraryKey } from '@/features/trip-planner/hooks/useItinerary';
import { dateInTrip, tripInstant } from '@/features/trip-planner/utils/schedule';
import type { TripResponse, UpdateTripRequest } from '../types/trip.types';
import { tripApi } from '../api/tripApi';
import { TRIP_KEYS } from '../hooks/useTrips';

export function TripSettingsDialog({ trip, onClose }: { trip: TripResponse; onClose: () => void }) {
  const id = useId();
  const client = useQueryClient();
  const [snapshot] = useState(trip);
  const [fields, setFields] = useState({ name: trip.name, destination: trip.destination, start: dateInTrip(trip.startDate), end: dateInTrip(trip.endDate), budget: String(trip.estimatedBudget ?? 0) });
  const mutation = useMutation({ mutationFn: (body: UpdateTripRequest) => tripApi.updateTrip(trip.id, body), onSuccess: async (result) => { client.setQueryData(TRIP_KEYS.detail(trip.id), result); await Promise.all([client.invalidateQueries({ queryKey: TRIP_KEYS.all }), client.invalidateQueries({ queryKey: itineraryKey(trip.id) })]); onClose(); }, onError: (error) => { if (httpStatus(error) === 409) void client.invalidateQueries({ queryKey: TRIP_KEYS.detail(trip.id) }); } });
  const stale = trip.collaborationVersion !== snapshot.collaborationVersion || httpStatus(mutation.error) === 409 || !Number.isInteger(snapshot.collaborationVersion);
  function submit(event: FormEvent) {
    event.preventDefault(); if (stale) return;
    const body: UpdateTripRequest = { expectedCollaborationVersion: snapshot.collaborationVersion };
    if (fields.name !== snapshot.name) body.name = fields.name;
    if (fields.destination !== snapshot.destination) body.destination = fields.destination;
    if (fields.start !== dateInTrip(snapshot.startDate)) body.startDate = tripInstant(fields.start);
    if (fields.end !== dateInTrip(snapshot.endDate)) body.endDate = tripInstant(fields.end, true);
    if (fields.budget !== String(snapshot.estimatedBudget ?? 0)) body.estimatedBudget = Number(fields.budget);
    mutation.mutate(body);
  }
  return <Modal title="Thông tin chuyến đi" labelledBy={id} onClose={onClose}><h2 id={id} className="sr-only">Thông tin chuyến đi</h2>
    <form onSubmit={submit} className="space-y-4"><fieldset disabled={mutation.isPending} className="space-y-4"><Input label="Tên chuyến đi" required maxLength={200} value={fields.name} onChange={(e) => setFields({ ...fields, name: e.target.value })} /><Input label="Điểm đến" required value={fields.destination} onChange={(e) => setFields({ ...fields, destination: e.target.value })} /><div className="grid grid-cols-2 gap-3"><Input label="Ngày đi" type="date" required value={fields.start} onChange={(e) => setFields({ ...fields, start: e.target.value })} /><Input label="Ngày về" type="date" min={fields.start} required value={fields.end} onChange={(e) => setFields({ ...fields, end: e.target.value })} /></div><Input label="Ngân sách dự kiến (đ)" type="number" min="0" step="1000" required value={fields.budget} onChange={(e) => setFields({ ...fields, budget: e.target.value })} /></fieldset>
      <p className="text-xs leading-6 text-text-secondary">Giờ theo Việt Nam. Khi đổi ngày, máy chủ sẽ kiểm tra lại lịch trình và các hoạt động hiện có.</p>
      {mutation.isError && <QueryError error={mutation.error} />}{stale && <p role="alert" className="text-xs leading-6 text-brand-primary-dark">Chuyến đi đã thay đổi. Đóng cửa sổ và mở lại để xem dữ liệu mới trước khi chỉnh sửa.</p>}
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Hủy</Button><Button type="submit" isLoading={mutation.isPending} disabled={stale}>Lưu thay đổi</Button></div>
    </form>
  </Modal>;
}
