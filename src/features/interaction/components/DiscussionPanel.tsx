import { MessageCircle, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { QueryError, LoadingState } from '@/components/feedback/QueryState';
import type { ItineraryItemResponse, TripMemberResponse } from '@/features/trip/types/trip.types';
import { useVotes } from '../hooks/useInteraction';
import { VoteCard } from './VoteCard';
import { CommentThread } from './CommentThread';

export function DiscussionPanel({ tripId, item, member, onExplore }: { tripId: string; item?: ItineraryItemResponse; member?: TripMemberResponse; onExplore: () => void }) {
  const votes = useVotes(tripId, item?.id || '');
  const hasPending = votes.data?.some((vote) => vote.resolutionState === 'PENDING');
  const latestConfirmed = votes.data?.filter((vote) => vote.resolutionState === 'CONFIRMED').sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.id;
  if (!item) return <div className="grid min-h-64 place-items-center p-6 text-center"><div><MessageCircle size={30} className="mx-auto text-text-secondary" /><h2 className="mt-4 text-sm font-bold">Cùng chọn một trải nghiệm</h2><p className="mt-2 text-xs leading-6 text-text-secondary">Chọn một hoạt động trong lịch trình để xem đề xuất, bình chọn và thảo luận.</p></div></div>;
  return <div className="space-y-6 p-4">
    <section className="rounded-2xl border-2 border-dashed border-brand-primary/25 bg-brand-primary-light/40 p-5 text-center"><span className="mx-auto grid size-10 place-items-center rounded-full bg-white text-brand-primary"><Plus size={20} /></span><h2 className="mt-3 text-sm font-bold">Đề xuất cho “{item.title}”</h2><p className="mt-2 text-xs leading-5 text-text-secondary">Mỗi ý tưởng là một lựa chọn cho cả nhóm.</p><Button size="sm" className="mt-4" variant="secondary" disabled={!member || member.role === 'VIEWER'} onClick={onExplore}>Tìm địa điểm đề xuất</Button></section>
    <section aria-label="Các cuộc bình chọn" className="space-y-3"><div className="flex justify-between"><h2 className="text-xs font-bold uppercase tracking-wider text-text-secondary">Bình chọn địa điểm</h2><span className="text-xs text-text-secondary">{votes.data?.length ?? '—'}</span></div>
      {votes.isPending ? <LoadingState /> : votes.isError ? <QueryError error={votes.error} retry={() => void votes.refetch()} /> : votes.data.length ? votes.data.map((vote) => <VoteCard key={vote.id} vote={vote} item={item} member={member} canReplace={!hasPending && vote.id === latestConfirmed} />) : <p className="rounded-xl bg-white p-4 text-xs leading-6 text-text-secondary">Chưa có đề xuất. Tìm địa điểm để mở bình chọn đầu tiên.</p>}
    </section>
    <CommentThread key={item.id} tripId={tripId} itemId={item.id} member={member} />
  </div>;
}
