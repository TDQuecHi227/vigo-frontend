import { useId, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { QueryError, LoadingState } from '@/components/feedback/QueryState';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { interactionKeys } from '@/features/interaction/api/interactionKeys';
import { tripApi } from '../api/tripApi';
import { TRIP_KEYS, useTripMembers } from '../hooks/useTrips';
import type { TripRole } from '../types/trip.types';

export function TripMembersDialog({ tripId, onClose }: { tripId: string; onClose: () => void }) {
  const id = useId();
  const client = useQueryClient();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const query = useTripMembers(tripId);
  const me = query.data?.find((member) => member.userId === user?.id);
  const [confirmation, setConfirmation] = useState<{ userId: string; leave?: boolean } | null>(null);
  const mutation = useMutation({ mutationFn: async (action: { userId: string; role?: TripRole; leave?: boolean }) => { if (action.role) await tripApi.updateMemberRole(tripId, action.userId, action.role); else if (action.leave) await tripApi.leaveTrip(tripId); else await tripApi.removeMember(tripId, action.userId); }, onSuccess: async (_, action) => { setConfirmation(null); if (action.leave) { client.removeQueries({ queryKey: TRIP_KEYS.detail(tripId) }); onClose(); navigate('/home'); } await Promise.all([client.invalidateQueries({ queryKey: TRIP_KEYS.all }), client.invalidateQueries({ queryKey: interactionKeys.all(tripId) })]); } });
  return <Modal title="Bạn đồng hành" labelledBy={id} onClose={onClose}><h2 id={id} className="sr-only">Bạn đồng hành</h2>
    {query.isPending ? <LoadingState /> : query.isError ? <QueryError error={query.error} retry={() => void query.refetch()} /> : <div className="space-y-3">{query.data.map((member) => <div key={member.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle p-3"><span className="min-w-0 text-xs font-semibold">{member.userId === user?.id ? `${user.displayName} (Bạn)` : member.displayName || `Thành viên ${member.userId.slice(-4)}`}</span>{me?.role === 'ORGANIZER' && member.role !== 'ORGANIZER' ? <div className="flex items-center gap-2"><select aria-label="Vai trò thành viên" value={member.role} disabled={mutation.isPending} onChange={(e) => mutation.mutate({ userId: member.userId, role: e.target.value as TripRole })} className="rounded-lg border border-border-subtle p-2 text-xs"><option value="MEMBER">Thành viên</option><option value="VIEWER">Chỉ xem</option></select><Button size="sm" variant="ghost" disabled={mutation.isPending} onClick={() => setConfirmation({ userId: member.userId })}>Xóa</Button></div> : <span className="text-[11px] text-text-secondary">{member.role === 'ORGANIZER' ? 'Trưởng nhóm' : member.role === 'MEMBER' ? 'Thành viên' : 'Chỉ xem'}</span>}</div>)}
    {me && me.role !== 'ORGANIZER' && <Button variant="secondary" className="mt-4" disabled={mutation.isPending} onClick={() => setConfirmation({ userId: me.userId, leave: true })}>Rời chuyến đi</Button>}</div>}
    {confirmation && <div className="mt-4 rounded-xl bg-surface-muted p-4 text-xs leading-6"><p>{confirmation.leave ? 'Bạn muốn rời chuyến đi này?' : 'Xóa thành viên này khỏi chuyến đi? Quyền truy cập của họ sẽ bị thu hồi.'}</p><div className="mt-3 flex gap-2"><Button size="sm" variant="danger" isLoading={mutation.isPending} onClick={() => mutation.mutate(confirmation)}>Xác nhận</Button><Button size="sm" variant="ghost" onClick={() => setConfirmation(null)}>Hủy</Button></div></div>}
    {mutation.isError && <div className="mt-3"><QueryError error={mutation.error} /></div>}
  </Modal>;
}
