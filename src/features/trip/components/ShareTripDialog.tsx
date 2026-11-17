import { useId, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { QueryError } from '@/components/feedback/QueryState';
import { tripApi } from '../api/tripApi';
import { TRIP_KEYS } from '../hooks/useTrips';
import type { CreateTripInvitationRequest, TripRole } from '../types/trip.types';

export function ShareTripDialog({ tripId, onClose }: { tripId: string; onClose: () => void }) {
  const id = useId();
  const client = useQueryClient();
  const [type, setType] = useState<'LINK' | 'EMAIL'>('LINK');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TripRole>('MEMBER');
  const [expiry, setExpiry] = useState('');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const query = useQuery({ queryKey: TRIP_KEYS.invitations(tripId), queryFn: () => tripApi.getInvitations(tripId) });
  const create = useMutation({ mutationFn: (data: CreateTripInvitationRequest) => tripApi.createInvitation(tripId, data), onSuccess: () => { setCopied(false); setCopyError(''); void client.invalidateQueries({ queryKey: TRIP_KEYS.invitations(tripId) }); } });
  function submit(event: FormEvent) { event.preventDefault(); create.mutate({ type, role, ...(type === 'EMAIL' ? { email: email.trim() } : {}), ...(expiry ? { expiresAt: new Date(expiry).toISOString() } : {}) }); }
  async function copy() { try { await navigator.clipboard.writeText(create.data!.invitationUrl!); setCopied(true); } catch { setCopyError('Chưa sao chép được. Bạn có thể chọn liên kết bên dưới để sao chép thủ công.'); } }
  return <Modal title="Cùng nhau lên đường" labelledBy={id} onClose={onClose}><h2 id={id} className="sr-only">Chia sẻ chuyến đi</h2>
    <form onSubmit={submit} className="space-y-4"><fieldset disabled={create.isPending} className="space-y-4"><label className="block text-xs font-semibold">Hình thức<select className="planner-field mt-2" value={type} onChange={(e) => setType(e.target.value as 'LINK' | 'EMAIL')}><option value="LINK">Liên kết mời</option><option value="EMAIL">Mời qua email</option></select></label>{type === 'EMAIL' && <Input label="Email người nhận" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}<label className="block text-xs font-semibold">Quyền khi tham gia<select className="planner-field mt-2" value={role} onChange={(e) => setRole(e.target.value as TripRole)}><option value="MEMBER">Thành viên</option><option value="VIEWER">Chỉ xem</option></select></label><Input label="Hết hạn (tùy chọn)" type="datetime-local" value={expiry} onChange={(e) => setExpiry(e.target.value)} /></fieldset><Button type="submit" isLoading={create.isPending}>Tạo lời mời</Button></form>
    {create.isError && <div className="mt-3"><QueryError error={create.error} /></div>}
    {create.data && <div role="status" className="mt-4 space-y-3 rounded-xl bg-brand-primary-light p-4 text-xs leading-6"><p className="font-bold">Đã tạo lời mời.</p>{create.data.invitation.emailDeliveryStatus && create.data.invitation.type === 'EMAIL' && <p>{create.data.invitation.emailDeliveryStatus === 'SENT' ? 'Email mời đã được gửi.' : create.data.invitation.emailDeliveryStatus === 'FAILED' ? 'Chưa gửi được email. Lời mời đã được tạo; bạn có thể dùng liên kết nếu có.' : 'Trạng thái gửi email: đang xử lý.'}</p>}{create.data.invitationUrl && <><input aria-label="Liên kết mời từ máy chủ" className="planner-field bg-white" readOnly value={create.data.invitationUrl} onFocus={(e) => e.target.select()} /><Button size="sm" variant="secondary" onClick={() => void copy()}>{copied ? 'Đã sao chép' : 'Sao chép liên kết'}</Button>{copyError && <p>{copyError}</p>}</>}</div>}
    <div className="mt-6 border-t border-border-subtle pt-4"><h3 className="mb-3 text-xs font-bold">Lời mời đã tạo</h3>{query.isError ? <QueryError error={query.error} /> : query.isPending ? <p className="text-xs text-text-secondary">Đang tải…</p> : query.data.length ? <ul className="space-y-2">{query.data.map((invite) => <li key={invite.id} className="flex items-center justify-between gap-2 rounded-lg bg-surface-muted p-3 text-xs"><span className="min-w-0 break-all">{invite.email || 'Liên kết mời'}<span className="mt-1 block text-[10px] text-text-secondary">{invite.role === 'VIEWER' ? 'Chỉ xem' : 'Thành viên'}</span></span><span className="text-[10px]">{invite.status}</span></li>)}</ul> : <p className="text-xs text-text-secondary">Chưa có lời mời.</p>}</div>
  </Modal>;
}
