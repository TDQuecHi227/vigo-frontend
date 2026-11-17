import { useCallback, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Map, MessagesSquare, Compass } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { QueryError, LoadingState } from '@/components/feedback/QueryState';
import { TripCanvasLayout, type PlannerView } from '@/layouts/TripCanvasLayout';
import { useTripById, useTripMembers } from '@/features/trip/hooks/useTrips';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { TripSettingsDialog } from '@/features/trip/components/TripSettingsDialog';
import { TripMembersDialog } from '@/features/trip/components/TripMembersDialog';
import { ShareTripDialog } from '@/features/trip/components/ShareTripDialog';
import { PlaceSearch } from '@/features/place/components/PlaceSearch';
import { MapPanel } from '@/features/place/components/MapPanel';
import type { Place } from '@/features/place/types/place.types';
import { placeApi } from '@/features/place/api/placeApi';
import { DiscussionPanel } from '@/features/interaction/components/DiscussionPanel';
import { ProposalDialog } from '@/features/interaction/components/ProposalDialog';
import { useTripEvents } from '@/features/collaboration/hooks/useTripEvents';
import type { ItineraryItemResponse } from '@/features/trip/types/trip.types';
import { useItinerary } from '../hooks/useItinerary';
import { PlannerHeader } from '../components/PlannerHeader';
import { PlannerSidebar } from '../components/PlannerSidebar';
import { DayTimeline } from '../components/DayTimeline';
import { ActivityDialog } from '../components/ActivityDialog';

export default function TripPlannerPage({ tripId }: { tripId: string }) {
  const trip = useTripById(tripId);
  const members = useTripMembers(tripId);
  const itinerary = useItinerary(tripId);
  const user = useAuthStore((state) => state.user);
  const connection = useTripEvents(tripId, trip.isSuccess && members.isSuccess);
  const [dayId, setDayId] = useState('');
  const [itemId, setItemId] = useState('');
  const [view, setView] = useState<PlannerView>('timeline');
  const [tab, setTab] = useState<'map' | 'discussion'>('discussion');
  const [dialog, setDialog] = useState<'settings' | 'members' | 'share' | 'days' | null>(null);
  const [activity, setActivity] = useState<{ item?: ItineraryItemResponse } | null>(null);
  const [proposal, setProposal] = useState<Place | null>(null);
  const [explore, setExplore] = useState(false);
  const day = itinerary.data?.days.find((value) => value.id === dayId) || itinerary.data?.days[0];
  const item = day?.items.find((value) => value.id === itemId) || day?.items[0];
  const member = members.data?.find((value) => value.userId === user?.id);
  const writable = !!member && member.role !== 'VIEWER';
  const organizer = member?.role === 'ORGANIZER';
  const showExplore = () => { setDialog(null); setExplore(true); setView('timeline'); requestAnimationFrame(() => document.getElementById('place-explore')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); };
  function propose(place: Place) { setProposal(place); if (!item) toast.info('Thêm hoặc chọn một hoạt động để đề xuất địa điểm này.'); }
  const drop = useMutation({ mutationFn: placeApi.resolve, onSuccess: propose });
  const selectMapItem = useCallback((id: string) => { setItemId(id); setView('timeline'); requestAnimationFrame(() => document.getElementById(`activity-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })); }, []);
  function selectItem(id: string) { setItemId(id); setTab('discussion'); setView('discussion'); }
  function changeDay(id: string) { setDayId(id); setItemId(''); setProposal(null); setDialog(null); setView('timeline'); }
  function changeView(value: PlannerView) { setView(value); if (value !== 'timeline') setTab(value); }
  const sidebar = <PlannerSidebar days={itinerary.data?.days || []} selectedDay={day?.id} onDay={changeDay} onExplore={showExplore} budget={trip.data?.estimatedBudget ?? Number.NaN} canEdit={organizer} onSettings={() => setDialog('settings')} />;
  if (trip.isPending) return <LoadingState label="Đang mở hành trình…" />;
  if (trip.isError || !trip.data) return <div className="mx-auto max-w-lg space-y-5 p-6"><QueryError error={trip.error || new Error('Không tìm thấy chuyến đi.')} retry={() => void trip.refetch()} /><Link className="auth-link inline-flex min-h-11 items-center text-sm" to="/home">Về trang chủ</Link></div>;
  return <>
    <TripCanvasLayout view={view} onView={changeView} sidebar={sidebar}
      header={<PlannerHeader trip={trip.data} members={members.data || []} member={member} connection={connection} onMenu={() => setDialog('days')} onShare={() => setDialog('share')} onMembers={() => setDialog('members')} onSettings={() => setDialog('settings')} />}
      dock={<><div className="flex shrink-0 gap-1 border-b border-border-subtle bg-white p-3" role="tablist" aria-label="Nội dung bên phải">{([{ id: 'map', label: 'Bản đồ', icon: Map }, { id: 'discussion', label: 'Thảo luận', icon: MessagesSquare }] as const).map(({ id, label, icon: Icon }) => <button key={id} role="tab" tabIndex={tab === id ? 0 : -1} aria-selected={tab === id} aria-controls={`panel-${id}`} id={`tab-${id}`} onKeyDown={(event) => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) { event.preventDefault(); const next = event.key === 'Home' ? 'map' : event.key === 'End' ? 'discussion' : id === 'map' ? 'discussion' : 'map'; setTab(next); setView(next); document.getElementById(`tab-${next}`)?.focus(); } }} onClick={() => { setTab(id); setView(id); }} className={`flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl text-xs font-bold ${tab === id ? 'bg-surface-muted text-text-primary' : 'text-text-secondary hover:bg-canvas-bg'}`}><Icon size={15} />{label}</button>)}</div>
        <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="min-h-0 flex-1 overflow-y-auto overscroll-contain" onDragOver={(event) => { if (writable && event.dataTransfer.types.includes('application/x-vigo-place')) event.preventDefault(); }} onDrop={(event) => {
          if (!writable) return; event.preventDefault();
          try { const payload: unknown = JSON.parse(event.dataTransfer.getData('application/x-vigo-place')); if (payload && typeof payload === 'object' && 'externalPlaceId' in payload && typeof payload.externalPlaceId === 'string' && payload.externalPlaceId.length <= 2048) drop.mutate(payload.externalPlaceId); } catch { /* Other drag types are ignored. */ }
        }}>
          {tab === 'map' ? <MapPanel items={day?.items || []} onSelect={selectMapItem} /> : <DiscussionPanel key={item?.id || 'empty'} tripId={tripId} item={item} member={member} onExplore={showExplore} />}
          {drop.isPending && <p role="status" className="p-4 text-xs">Đang chuẩn bị đề xuất…</p>}{drop.isError && <div className="p-4"><QueryError error={drop.error} /></div>}
        </div></>}
    >
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-6 pb-14 sm:px-7 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-text-secondary">Hành trình của nhóm · <span className="font-semibold text-text-body">{trip.data.destination}</span></p><button onClick={() => setExplore(!explore)} aria-expanded={explore} aria-controls="place-explore" className="auth-link flex min-h-10 items-center gap-1 text-xs"><Compass size={15} />{explore ? 'Ẩn khám phá' : 'Khám phá địa điểm'}</button></div>
        {members.isError && <QueryError error={members.error} retry={() => void members.refetch()} />}
        {member?.role === 'VIEWER' && <p className="rounded-xl bg-white p-3 text-xs text-text-secondary">Bạn có quyền xem hành trình và thảo luận của nhóm.</p>}
        {explore && <div id="place-explore" className="scroll-mt-4"><PlaceSearch destination={trip.data.destination} canPropose={writable} onPropose={propose} /></div>}
        {itinerary.isPending ? <LoadingState label="Đang tải lịch trình…" /> : itinerary.isError ? <QueryError error={itinerary.error} retry={() => void itinerary.refetch()} /> : day ? <><div className="flex gap-2 overflow-x-auto pb-1 xl:hidden" aria-label="Chọn ngày">{itinerary.data.days.map((value) => <button key={value.id} className={`min-h-10 shrink-0 rounded-full border px-4 text-xs font-bold ${day.id === value.id ? 'border-brand-primary bg-brand-primary-light text-brand-primary-dark' : 'border-border-subtle bg-white'}`} onClick={() => changeDay(value.id)}>Ngày {value.dayNumber}</button>)}</div><DayTimeline day={day} selectedItem={item?.id} writable={writable} onSelect={selectItem} onCreate={() => setActivity({})} onEdit={(value) => setActivity({ item: value })} /></> : <p className="rounded-2xl border border-border-subtle bg-white p-6 text-sm text-text-secondary">Chưa có ngày lịch trình cho chuyến đi này.</p>}
      </div>
    </TripCanvasLayout>
    {activity && day && writable && <ActivityDialog tripId={tripId} day={day} item={activity.item} onClose={() => setActivity(null)} />}
    {proposal && item && writable && <ProposalDialog key={`${item.id}-${proposal.id}`} tripId={tripId} item={item} place={proposal} onClose={() => setProposal(null)} />}
    {dialog === 'settings' && organizer && <TripSettingsDialog trip={trip.data} onClose={() => setDialog(null)} />}
    {dialog === 'members' && <TripMembersDialog tripId={tripId} onClose={() => setDialog(null)} />}
    {dialog === 'share' && writable && <ShareTripDialog tripId={tripId} onClose={() => setDialog(null)} />}
    {dialog === 'days' && <Modal title="Hành trình của bạn" onClose={() => setDialog(null)}>{sidebar}</Modal>}
  </>;
}
