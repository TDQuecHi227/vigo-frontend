import { useState } from 'react';
import { Check, CheckCircle2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { QueryError } from '@/components/feedback/QueryState';
import { usePlace } from '@/features/place/hooks/usePlace';
import type { ItineraryItemResponse, TripMemberResponse } from '@/features/trip/types/trip.types';
import type { Vote, VoteOption } from '../types/interaction.types';
import { voteApi } from '../api/voteApi';
import { useInteractionMutation } from '../hooks/useInteraction';
import { nextActionLabel, confirmableOptions } from '../lib/votePresentation';
import { VoteActionDialog, type VoteAction } from './VoteActionDialog';

function Option({ option, vote, canVote, pending, onVote }: { option: VoteOption; vote: Vote; canVote: boolean; pending: boolean; onVote: () => void }) {
  const place = usePlace(option.placeId);
  const mine = option.id === vote.myOptionId;
  const confirmed = option.id === vote.selectedOptionId && vote.resolutionState === 'CONFIRMED';
  const percentage = vote.totalBallots ? Math.round(option.voteCount / vote.totalBallots * 100) : 0;
  return <button type="button" onClick={onVote} aria-pressed={mine} disabled={!canVote || pending} className={`w-full rounded-xl border p-3 text-left transition-colors disabled:cursor-default ${mine || confirmed ? 'border-brand-primary bg-brand-primary-light/40' : 'border-border-subtle bg-white hover:bg-canvas-bg'}`}>
    <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h4 className="text-xs font-bold leading-5">{place.data?.place.name || (place.isError ? 'Chưa tải được địa điểm' : 'Đang tải địa điểm…')}</h4><p className="mt-1 line-clamp-2 text-[11px] leading-5 text-text-secondary">{place.data?.place.address || 'Địa điểm đã được đề xuất'}</p></div>{mine || confirmed ? <CheckCircle2 size={19} className="shrink-0 text-brand-primary" /> : <span className="mt-1 size-4 shrink-0 rounded-full border border-border-subtle" />}</div>
    <div className="mt-3 flex items-center gap-3"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted"><span className="block h-full rounded-full bg-brand-primary" style={{ width: `${Math.min(100, percentage)}%` }} /></span><span className="shrink-0 text-[10px] font-semibold">{option.voteCount} phiếu · {percentage}%</span></div>
    {mine && <p className="mt-2 text-[10px] font-semibold text-brand-primary-dark">Lựa chọn của bạn</p>}{confirmed && <p className="mt-2 text-[10px] font-semibold">Địa điểm đã chốt</p>}
  </button>;
}
export function VoteCard({ vote, item, member, canReplace = false }: { vote: Vote; item: ItineraryItemResponse; member?: TripMemberResponse; canReplace?: boolean }) {
  const [action, setAction] = useState<VoteAction | null>(null);
  const canVote = !!member && member.role !== 'VIEWER' && vote.nextAction === 'VOTING';
  const organizer = member?.role === 'ORGANIZER';
  const canEditDeadline = !!member && member.role !== 'VIEWER' && (organizer || member.userId === vote.createdByUserId) && vote.nextAction === 'VOTING';
  const mutation = useInteractionMutation(vote.tripId, (input: { optionId?: string; version: number }) => input.optionId ? voteApi.cast(vote.tripId, vote.id, input.optionId, input.version) : voteApi.withdraw(vote.tripId, vote.id, input.version));
  const resolved = vote.resolutionState !== 'PENDING';
  const label = vote.resolutionState === 'CONFIRMED' ? 'Đã chốt địa điểm' : vote.resolutionState === 'CANCELLED' ? 'Đã hủy' : vote.resolutionState === 'SUPERSEDED' ? 'Đã được thay thế' : nextActionLabel[vote.nextAction];
  return <article id={`vote-${vote.id}`} className="space-y-3 rounded-2xl border border-border-subtle bg-white p-4 shadow-xs">
    <div className="flex items-start justify-between gap-2"><div><span className="rounded-md bg-brand-primary-light px-2 py-1 text-[10px] font-bold text-brand-primary-dark">{label}</span><h3 className="mt-2 text-sm font-bold">{item.title}</h3></div><span className="text-[10px] text-text-secondary">Vòng {vote.roundNumber}</span></div>
    <p className="text-[11px] leading-5 text-text-secondary">Hạn: {new Date(vote.expiresAt).toLocaleString('vi-VN')} · {vote.totalBallots} phiếu</p>
    {vote.reconfirmationRequired && <p className="rounded-lg bg-brand-primary-light p-2 text-xs leading-5 text-brand-primary-dark">Thành viên hoặc quyền đã thay đổi. Cần kiểm tra và chốt lại kết quả.</p>}
    <div className="space-y-2">{vote.options.map((option) => <Option key={option.id} option={option} vote={vote} canVote={canVote} pending={mutation.isPending} onVote={() => mutation.mutate({ optionId: option.id, version: vote.version })} />)}</div>
    {mutation.isError && <QueryError error={mutation.error} />}
    {canVote && vote.myOptionId && <Button size="sm" variant="ghost" className="w-full" isLoading={mutation.isPending} onClick={() => mutation.mutate({ version: vote.version })}>Rút phiếu của tôi</Button>}
    {vote.nextAction === 'FOLLOW_RUNOFF' && vote.nextVoteId && <a className="auth-link flex min-h-10 items-center justify-center text-xs" href={`#vote-${vote.nextVoteId}`}>Xem vòng bình chọn phụ</a>}
    {(organizer || canEditDeadline) && <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-3">
      {organizer && confirmableOptions(vote).length > 0 && <Button size="sm" variant="cta" leftIcon={<Check size={14} />} onClick={() => setAction('confirm')}>Chốt địa điểm</Button>}
      {organizer && !resolved && ['VOTING', 'AWAITING_RESOLUTION'].includes(vote.nextAction) && <Button size="sm" variant="secondary" onClick={() => setAction('close')}>{vote.nextAction === 'AWAITING_RESOLUTION' ? 'Xử lý kết quả' : 'Đóng bình chọn'}</Button>}
      {canEditDeadline && <Button size="sm" variant="ghost" onClick={() => setAction('deadline')}>Sửa thời hạn</Button>}
      {organizer && vote.nextAction === 'REOPEN_ONCE' && <Button size="sm" variant="secondary" onClick={() => setAction('reopen')}>Mở lại một lần</Button>}
      {organizer && vote.nextAction === 'ORGANIZER_CHOOSE_OR_CANCEL' && <Button size="sm" variant="ghost" onClick={() => setAction('cancel')}>Hủy bình chọn</Button>}
      {organizer && canReplace && vote.resolutionState === 'CONFIRMED' && <Button size="sm" variant="secondary" leftIcon={<RotateCcw size={13} />} onClick={() => setAction('replacement')}>Chọn lại địa điểm</Button>}
    </div>}
    {action && (organizer || (action === 'deadline' && canEditDeadline)) && <VoteActionDialog vote={vote} item={item} action={action} onClose={() => setAction(null)} />}
  </article>;
}
