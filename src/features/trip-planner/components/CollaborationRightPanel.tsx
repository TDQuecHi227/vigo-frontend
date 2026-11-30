import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Layers,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Loader2,
  Check,
} from 'lucide-react';
import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import type { TripRole } from '@/features/trip/types/trip.types';
import type { ItineraryDay, ItineraryItemResponse } from '../types/planner.types';
import type {
  CommentResponse,
  DroppedPlaceData,
  VoteCardViewModel,
  VoteResponse,
} from '../types/vote.types';
import { SmartDropzone } from './SmartDropzone';
import { VotingCard } from './VotingCard';
import {
  InteractiveMapPreview,
  MAP_STYLE_OPTIONS,
  type MapStyleId,
} from './InteractiveMapPreview';

interface CollaborationRightPanelProps {
  tripId?: string;
  currentDay?: ItineraryDay;
  defaultCenter?: { latitude: number; longitude: number };
  voteCards: VoteCardViewModel[];
  placesById: Record<string, ResolvedPlaceResponse>;
  commentsByItemId: Record<string, CommentResponse[]>;
  currentUserId?: string;
  currentUserRole?: TripRole;
  isVotesLoading?: boolean;
  busyVoteId?: string | null;
  onRefreshVotes?: () => void;
  onDropPlace?: (placeData: DroppedPlaceData) => void;
  onCastBallot: (vote: VoteResponse, optionId: string) => Promise<void>;
  onWithdrawBallot: (vote: VoteResponse) => Promise<void>;
  onCloseVote: (vote: VoteResponse) => Promise<void>;
  onConfirmVote: (
    vote: VoteResponse,
    item: ItineraryItemResponse,
    optionId: string
  ) => Promise<void>;
  onReopenVote: (vote: VoteResponse, expiresAtIso: string) => Promise<void>;
  onCancelVote: (vote: VoteResponse) => Promise<void>;
  onUpdateDeadline: (vote: VoteResponse, expiresAtIso: string) => Promise<void>;
  onCreateComment: (itemId: string, content: string) => Promise<void>;
  onUpdateComment: (
    itemId: string,
    commentId: string,
    content: string,
    expectedVersion: number
  ) => Promise<void>;
  onDeleteComment: (
    itemId: string,
    commentId: string,
    expectedVersion: number
  ) => Promise<void>;
}

export const CollaborationRightPanel: React.FC<CollaborationRightPanelProps> = ({
  tripId,
  currentDay,
  defaultCenter,
  voteCards,
  placesById,
  commentsByItemId,
  currentUserId,
  currentUserRole,
  isVotesLoading = false,
  busyVoteId = null,
  onRefreshVotes,
  onDropPlace,
  onCastBallot,
  onWithdrawBallot,
  onCloseVote,
  onConfirmVote,
  onReopenVote,
  onCancelVote,
  onUpdateDeadline,
  onCreateComment,
  onUpdateComment,
  onDeleteComment,
}) => {
  const [activeTab, setActiveTab] = useState<'poll' | 'map'>('map');
  const [showConfirmed, setShowConfirmed] = useState(false);
  const [mapStyle, setMapStyle] = useState<MapStyleId>('google-standard');
  const [isLayerMenuOpen, setIsLayerMenuOpen] = useState(false);
  const layerMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isLayerMenuOpen) return;
    const handleMouseDown = (event: MouseEvent) => {
      if (layerMenuRef.current && !layerMenuRef.current.contains(event.target as Node)) {
        setIsLayerMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [isLayerMenuOpen]);

  const canInteract = currentUserRole === 'ORGANIZER' || currentUserRole === 'MEMBER';
  const isViewer = currentUserRole === 'VIEWER';

  const pendingCards = voteCards.filter(
    (card) => card.vote.resolutionState === 'PENDING'
  );
  const confirmedCards = voteCards.filter(
    (card) => card.vote.resolutionState === 'CONFIRMED'
  );

  return (
    <section className="w-full lg:w-[550px] shrink-0 bg-[#F8FAFC] flex flex-col h-full overflow-hidden relative border-t lg:border-t-0 select-none">
      {/* Top Header Bar with Segmented Control & Tools */}
      <div className="h-14 px-3 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.02)] z-20">
        {/* Segmented Control Pill */}
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl w-full max-w-[270px]">
          <button
            onClick={() => setActiveTab('map')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[12px] transition-all cursor-pointer ${activeTab === 'map'
              ? 'bg-white text-slate-900 font-bold shadow-sm'
              : 'text-slate-500 hover:text-slate-800 font-medium'
              }`}
          >
            <span>Bản đồ</span>
          </button>

          <button
            onClick={() => setActiveTab('poll')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[12px] font-bold transition-all cursor-pointer ${activeTab === 'poll'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-500 hover:text-slate-800 font-medium'
              }`}
          >
            <span>Thảo luận ({pendingCards.length})</span>
          </button>
        </div>

        {/* Action Pills */}
        <div className="flex items-center gap-1.5">
          <button
            className="flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-white border border-slate-200 shadow-xs hover:bg-slate-50 px-2.5 py-1.5 rounded-full transition-colors"
            title="Xuất lịch trình & Bản đồ"
          >
            <Download className="h-3.5 w-3.5 text-orange-600" />
            <span>Xuất file</span>
          </button>
          <div ref={layerMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsLayerMenuOpen((prev) => !prev)}
              className={`w-8 h-8 flex items-center justify-center rounded-full border shadow-xs transition-colors cursor-pointer ${
                isLayerMenuOpen
                  ? 'text-[#FF6500] bg-orange-50 border-orange-300'
                  : 'text-slate-500 hover:text-slate-800 bg-white border-slate-200 hover:bg-slate-50'
              }`}
              title="Lớp bản đồ"
              aria-label="Lớp bản đồ"
              aria-expanded={isLayerMenuOpen}
            >
              <Layers className="h-3.5 w-3.5" />
            </button>

            {isLayerMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-56 rounded-xl bg-white border border-slate-200 shadow-lg p-1.5 z-50">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Màu &amp; lớp bản đồ
                </div>
                {MAP_STYLE_OPTIONS.map((option) => {
                  const selected = mapStyle === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setMapStyle(option.id);
                        setActiveTab('map');
                        setIsLayerMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-orange-50 text-slate-900'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-slate-300 shrink-0"
                        style={{ backgroundColor: option.swatch }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[12px] font-semibold leading-tight">
                          {option.label}
                        </div>
                        <div className="text-[10.5px] text-slate-500 truncate">
                          {option.description}
                        </div>
                      </div>
                      {selected && <Check className="h-3.5 w-3.5 text-[#FF6500] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tab Content: Voting / Discussion */}
      {activeTab === 'poll' && (
        <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4">
          {/* Smart Dropzone (for Organizer & Member only) */}
          {canInteract && <SmartDropzone onDropPlace={onDropPlace} />}

          {isViewer && (
            <div className="bg-slate-100/80 border border-slate-200 rounded-xl px-3 py-2 text-[11.5px] text-slate-600">
              Bạn đang ở chế độ <strong>Chỉ xem (Viewer)</strong> — không thể đề xuất địa điểm, bỏ phiếu hoặc bình luận.
            </div>
          )}

          {/* Active Polls Header */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Cuộc bình chọn đang mở ({pendingCards.length})
            </span>
            {onRefreshVotes && (
              <button
                type="button"
                onClick={onRefreshVotes}
                disabled={isVotesLoading}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                title="Làm mới danh sách bình chọn"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isVotesLoading ? 'animate-spin' : ''}`}
                />
              </button>
            )}
          </div>

          {/* Active Vote Cards Stream */}
          {isVotesLoading && voteCards.length === 0 ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#FF6500]" />
              <span>Đang tải danh sách bình chọn...</span>
            </div>
          ) : pendingCards.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-6 text-center space-y-1.5">
              <p className="text-xs font-bold text-slate-700">
                Chưa có cuộc bình chọn nào đang mở
              </p>
              <p className="text-[11.5px] text-slate-500 leading-relaxed">
                {isViewer
                  ? 'Hiện chưa có cuộc bình chọn nào đang mở.'
                  : 'Hãy tìm kiếm địa điểm ở hoạt động bên trái hoặc kéo thả vào Smart Dropzone để mở bình chọn cho cả nhóm.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {pendingCards.map((card) => (
                <VotingCard
                  key={card.vote.id}
                  card={card}
                  placesById={placesById}
                  comments={commentsByItemId[card.item.id] || []}
                  currentUserId={currentUserId}
                  currentUserRole={currentUserRole}
                  isBusy={busyVoteId === card.vote.id}
                  onCastBallot={onCastBallot}
                  onWithdrawBallot={onWithdrawBallot}
                  onCloseVote={onCloseVote}
                  onConfirmVote={onConfirmVote}
                  onReopenVote={onReopenVote}
                  onCancelVote={onCancelVote}
                  onUpdateDeadline={onUpdateDeadline}
                  onCreateComment={onCreateComment}
                  onUpdateComment={onUpdateComment}
                  onDeleteComment={onDeleteComment}
                />
              ))}
            </div>
          )}

          {/* Confirmed History Section */}
          {confirmedCards.length > 0 && (
            <div className="pt-2 border-t border-slate-200/80 space-y-3">
              <button
                type="button"
                onClick={() => setShowConfirmed((prev) => !prev)}
                className="w-full flex items-center justify-between text-[11px] font-bold tracking-wider text-slate-500 hover:text-slate-800 uppercase cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  {showConfirmed ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                  <span>Đã chốt vào lịch trình ({confirmedCards.length})</span>
                </span>
              </button>

              {showConfirmed && (
                <div className="space-y-3">
                  {confirmedCards.map((card) => (
                    <VotingCard
                      key={card.vote.id}
                      card={card}
                      placesById={placesById}
                      comments={commentsByItemId[card.item.id] || []}
                      currentUserId={currentUserId}
                      currentUserRole={currentUserRole}
                      isBusy={busyVoteId === card.vote.id}
                      onCastBallot={onCastBallot}
                      onWithdrawBallot={onWithdrawBallot}
                      onCloseVote={onCloseVote}
                      onConfirmVote={onConfirmVote}
                      onReopenVote={onReopenVote}
                      onCancelVote={onCancelVote}
                      onUpdateDeadline={onUpdateDeadline}
                      onCreateComment={onCreateComment}
                      onUpdateComment={onUpdateComment}
                      onDeleteComment={onDeleteComment}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Map Canvas */}
      {activeTab === 'map' && (
        <div className="flex-1 flex flex-col h-[calc(100%-3.5rem)]">
          <InteractiveMapPreview
            tripId={tripId}
            currentDay={currentDay}
            placesById={placesById}
            defaultCenter={defaultCenter}
            mapStyle={mapStyle}
          />
        </div>
      )}
    </section>
  );
};
