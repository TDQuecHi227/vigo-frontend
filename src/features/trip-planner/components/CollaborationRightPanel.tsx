import React, { useEffect, useRef, useState } from 'react';
import {
  Layers,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Loader2,
  Check,
  MessageCircle,
  MessageSquare,
  MapPin,
  Send,
  Trash2,
  X,
  Flag,
} from 'lucide-react';
import { ReportModal } from '@/features/moderation/components/ReportModal';
import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import type { TripRole } from '@/features/trip/types/trip.types';
import type { ItineraryDay, ItineraryItemResponse, RouteResponse } from '../types/planner.types';
import type {
  CommentResponse,
  DroppedPlaceData,
  VoteCardViewModel,
  VoteResponse,
} from '../types/vote.types';
import { SmartDropzone } from './SmartDropzone';
import { VotingCard } from './VotingCard';
import { InteractiveMapPreview, type MapControlsProps } from './InteractiveMapPreview';
import { MAP_STYLE_OPTIONS, type MapStyleId } from '../constants/mapStyles';

export interface CollaborationRightPanelTopBarProps {
  activeTab: 'poll' | 'map';
  onActiveTabChange: (tab: 'poll' | 'map') => void;
  pendingCount: number;
  mapStyle: MapStyleId;
  onMapStyleChange: (style: MapStyleId) => void;
  className?: string;
}

export const CollaborationRightPanelTopBar: React.FC<CollaborationRightPanelTopBarProps> = ({
  activeTab,
  onActiveTabChange,
  pendingCount,
  mapStyle,
  onMapStyleChange,
  className = '',
}) => {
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

  return (
    <div
      className={`h-14 px-3 bg-white border-b border-border-default flex items-center justify-between shrink-0 shadow-sm z-20 ${className}`}
    >
      {/* Segmented Control Pill */}
      <div className="flex items-center gap-1 bg-secondary-soft p-1 rounded-xl w-full max-w-[270px]">
        <button
          onClick={() => onActiveTabChange('map')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[12px] transition-all cursor-pointer ${
            activeTab === 'map'
              ? 'bg-white text-ink-primary font-bold shadow-sm'
              : 'text-ink-secondary hover:text-ink-primary font-medium'
          }`}
        >
          <span>Bản đồ</span>
        </button>

        <button
          onClick={() => onActiveTabChange('poll')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[12px] font-bold transition-all cursor-pointer ${
            activeTab === 'poll'
              ? 'bg-white text-ink-primary font-bold shadow-sm'
              : 'text-ink-secondary hover:text-ink-primary font-medium'
          }`}
        >
          <span>Thảo luận ({pendingCount})</span>
        </button>
      </div>

      {/* Action Pills */}
      <div className="flex items-center gap-1.5">
        {activeTab === 'map' && (
          <div ref={layerMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsLayerMenuOpen((prev) => !prev)}
              className={`w-8 h-8 flex items-center justify-center rounded-full border shadow-sm transition-colors cursor-pointer ${
                isLayerMenuOpen
                  ? 'text-ink-primary bg-secondary-soft border-secondary'
                  : 'text-ink-secondary hover:text-ink-primary bg-white border-border-default hover:bg-surface'
              }`}
              title="Lớp bản đồ"
              aria-label="Lớp bản đồ"
              aria-expanded={isLayerMenuOpen}
            >
              <Layers className="h-3.5 w-3.5" />
            </button>

            {isLayerMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-56 rounded-xl bg-white border border-border-default shadow-lg p-1.5 z-50">
                <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                  Màu &amp; lớp bản đồ
                </div>
                {MAP_STYLE_OPTIONS.map((option) => {
                  const selected = mapStyle === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        onMapStyleChange(option.id);
                        onActiveTabChange('map');
                        setIsLayerMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-secondary-soft text-ink-primary'
                          : 'hover:bg-surface text-ink-secondary hover:text-ink-primary'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-border-default shrink-0"
                        style={{ backgroundColor: option.swatch }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[12px] font-semibold leading-tight">
                          {option.label}
                        </div>
                        <div className="text-[11px] text-ink-secondary truncate">
                          {option.description}
                        </div>
                      </div>
                      {selected && <Check className="h-3.5 w-3.5 text-ink-primary shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface CollaborationRightPanelProps extends MapControlsProps {
  tripId?: string;
  currentDay?: ItineraryDay;
  allDays?: ItineraryDay[];
  defaultCenter?: { latitude: number; longitude: number };
  vehicle?: 'car' | 'bike';
  onVehicleChange?: (vehicle: 'car' | 'bike') => void;
  routeData?: RouteResponse | null;
  isRouteLoading?: boolean;
  isRouteError?: boolean;
  selectedItemId?: string | null;
  onSelectItem?: (itemId: string, dayId: string) => void;
  activeTab?: 'poll' | 'map';
  onActiveTabChange?: (tab: 'poll' | 'map') => void;
  focusedCommentItemId?: string | null;
  onClearFocusedCommentItem?: () => void;
  mapStyle?: MapStyleId;
  onMapStyleChange?: (style: MapStyleId) => void;
  className?: string;
  voteCards: VoteCardViewModel[];
  placesById: Record<string, ResolvedPlaceResponse>;
  commentsByItemId: Record<string, CommentResponse[]>;
  currentUserId?: string;
  currentUserRole?: TripRole;
  isVotesLoading?: boolean;
  busyVoteId?: string | null;
  onRefreshVotes?: () => void;
  onDropPlace?: (placeData: DroppedPlaceData) => void;
  onOpenCreatePoll?: () => void;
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
  allDays,
  defaultCenter,
  vehicle,
  onVehicleChange,
  routeData,
  isRouteLoading,
  isRouteError,
  routeError, onRetryRoute, previewPlace, onClearPreview, onExplorePlaces, onReloadPlaces,
  inspectedFoodSuggestion,
  onCloseInspectedFoodSuggestion,
  previewSearchPlace,
  onClosePreviewSearchPlace,
  onProposeSearchPlace,
  onQuickAddFoodSuggestion,
  onProposeFoodSuggestionToVote,
  attachingSuggestionKey,
  canWriteItinerary,
  onClearSelectedItem,
  onOpenItemComments,
  selectedItemId,
  onSelectItem,
  activeTab: controlledActiveTab,
  onActiveTabChange,
  focusedCommentItemId = null,
  onClearFocusedCommentItem,
  mapStyle: controlledMapStyle,
  onMapStyleChange,
  className = '',
  voteCards,
  placesById,
  commentsByItemId,
  currentUserId,
  currentUserRole,
  isVotesLoading = false,
  busyVoteId = null,
  onRefreshVotes,
  onDropPlace,
  onOpenCreatePoll,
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
  const [internalActiveTab, setInternalActiveTab] = useState<'poll' | 'map'>('map');
  const [reportingComment, setReportingComment] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [isLayerMenuOpen, setIsLayerMenuOpen] = useState(false);
  const layerMenuRef = useRef<HTMLDivElement>(null);
  const [isGlobalDraggingPlace, setIsGlobalDraggingPlace] = useState(false);
  const [isOverMapDropzone, setIsOverMapDropzone] = useState(false);
  const dragDepthRef = useRef(0);
  const activeTab = controlledActiveTab ?? internalActiveTab;
  const setActiveTab = (tab: 'poll' | 'map') => {
    setInternalActiveTab(tab);
    onActiveTabChange?.(tab);
  };
  const [showConfirmed, setShowConfirmed] = useState(false);
  const [focusedCommentText, setFocusedCommentText] = useState('');
  const [isSendingFocusedComment, setIsSendingFocusedComment] = useState(false);
  const [internalMapStyle, setInternalMapStyle] = useState<MapStyleId>('google-standard');
  const mapStyle = controlledMapStyle ?? internalMapStyle;
  const setMapStyle = (style: MapStyleId) => {
    setInternalMapStyle(style);
    onMapStyleChange?.(style);
  };

  const canInteract = currentUserRole === 'ORGANIZER' || currentUserRole === 'MEMBER';
  const isViewer = currentUserRole === 'VIEWER';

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

  useEffect(() => {
    if (!canInteract || activeTab !== 'map') {
      dragDepthRef.current = 0;
      return;
    }
    const hasPlaceData = (event: DragEvent) => {
      const types = Array.from(event.dataTransfer?.types || []);
      return types.includes('application/json') || types.includes('text/plain');
    };
    const handleDragEnter = (event: DragEvent) => {
      if (!hasPlaceData(event)) return;
      dragDepthRef.current += 1;
      setIsGlobalDraggingPlace(true);
    };
    const handleDragLeave = () => {
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsGlobalDraggingPlace(false);
        setIsOverMapDropzone(false);
      }
    };
    const handleDragEnd = () => {
      dragDepthRef.current = 0;
      setIsGlobalDraggingPlace(false);
      setIsOverMapDropzone(false);
    };
    const handleDrop = () => {
      dragDepthRef.current = 0;
      setIsGlobalDraggingPlace(false);
      setIsOverMapDropzone(false);
    };
    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('dragend', handleDragEnd);
    window.addEventListener('drop', handleDrop);
    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('dragend', handleDragEnd);
      window.removeEventListener('drop', handleDrop);
    };
  }, [canInteract, activeTab]);

  const handleMapDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsGlobalDraggingPlace(false);
    setIsOverMapDropzone(false);
    try {
      const rawData = e.dataTransfer.getData('application/json');
      if (rawData) {
        const data = JSON.parse(rawData);
        onDropPlace?.(data);
        return;
      }
      const textData = e.dataTransfer.getData('text/plain');
      if (textData) {
        onDropPlace?.({ title: textData, name: textData });
      }
    } catch (err) {
      console.error('Failed to parse dropped place data', err);
    }
  };

  const pendingCards = voteCards.filter(
    (card) => card.vote.resolutionState === 'PENDING'
  );
  const confirmedCards = voteCards.filter(
    (card) => card.vote.resolutionState === 'CONFIRMED'
  );

  const focusedStandaloneItem = focusedCommentItemId
    ? (() => {
        const hasPendingCard = pendingCards.some((c) => c.item.id === focusedCommentItemId);
        if (hasPendingCard) return null;
        for (const day of allDays || []) {
          const found = (day.items || []).find((it) => it.id === focusedCommentItemId);
          if (found) return { item: found, dayLabel: day.label || `Ngày ${day.dayNumber}` };
        }
        return null;
      })()
    : null;

  const handleSendFocusedComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!focusedStandaloneItem || !focusedCommentText.trim()) return;
    setIsSendingFocusedComment(true);
    try {
      await onCreateComment(focusedStandaloneItem.item.id, focusedCommentText.trim());
      setFocusedCommentText('');
    } finally {
      setIsSendingFocusedComment(false);
    }
  };

  const mapFloatingActions = (
    <div className="flex flex-col items-end gap-1.5 mb-1.5">
      <button
        type="button"
        onClick={() => setActiveTab('poll')}
        className="relative w-9 h-9 rounded-full bg-white/95 hover:bg-white text-ink-secondary hover:text-ink-primary shadow-sm border border-slate-200 flex items-center justify-center transition-colors cursor-pointer"
        title={`Thảo luận (${pendingCards.length})`}
        aria-label={`Mở thảo luận, ${pendingCards.length} cuộc bình chọn đang mở`}
      >
        <MessageSquare className="h-4 w-4" aria-hidden="true" />
        {pendingCards.length > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 min-w-4 h-4 px-1 rounded-full border border-white bg-primary text-white text-[10px] font-bold leading-4 flex items-center justify-center"
          >
            {pendingCards.length > 9 ? '9+' : pendingCards.length}
          </span>
        )}
      </button>

      <div ref={layerMenuRef} className="relative">
        <button
          type="button"
          onClick={() => setIsLayerMenuOpen((prev) => !prev)}
          className={`w-9 h-9 rounded-full shadow-sm border flex items-center justify-center transition-colors cursor-pointer ${
            isLayerMenuOpen
              ? 'text-ink-primary bg-secondary-soft border-secondary'
              : 'bg-white/95 hover:bg-white text-ink-secondary hover:text-ink-primary border-slate-200'
          }`}
          title="Lớp bản đồ"
          aria-label="Lớp bản đồ"
          aria-expanded={isLayerMenuOpen}
        >
          <Layers className="h-4 w-4" aria-hidden="true" />
        </button>

        {isLayerMenuOpen && (
          <div className="absolute right-0 mt-1.5 w-56 rounded-xl bg-white border border-border-default shadow-lg p-1.5 z-50">
            <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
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
                    setIsLayerMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-secondary-soft text-ink-primary'
                      : 'hover:bg-surface text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-border-default shrink-0"
                    style={{ backgroundColor: option.swatch }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-semibold leading-tight">
                      {option.label}
                    </div>
                    <div className="text-[11px] text-ink-secondary truncate">
                      {option.description}
                    </div>
                  </div>
                  {selected && <Check className="h-3.5 w-3.5 text-ink-primary shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <section
      className={`w-full lg:flex-1 lg:min-w-[300px] bg-surface flex flex-col h-full overflow-hidden relative border-t lg:border-t-0 select-none ${className}`}
    >
      {/* Tab Content: Voting / Discussion */}
      {activeTab === 'poll' && (
        <>
          <div className="h-14 px-4 bg-white border-b border-border-default flex items-center justify-between shrink-0 z-20">
            <div className="flex items-center gap-2 min-w-0">
              <MessageSquare className="h-4 w-4 text-ink-primary shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-bold text-ink-primary truncate">
                Thảo luận
              </h2>
              {pendingCards.length > 0 && (
                <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-primary-soft text-primary text-[11px] font-bold">
                  {pendingCards.length}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('map')}
              className="w-8 h-8 rounded-full flex items-center justify-center text-ink-secondary hover:text-ink-primary hover:bg-surface transition-colors cursor-pointer"
              title="Quay lại bản đồ"
              aria-label="Quay lại bản đồ"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4">
          {/* Focused Item Comments Card (when opened from Timeline badge without an active poll) */}
          {focusedStandaloneItem && (
            <div
              id="focused-item-comments"
              className="bg-white border border-secondary rounded-2xl p-3.5 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink-primary">
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Bình luận hoạt động • {focusedStandaloneItem.dayLabel}</span>
                  </div>
                  <h4 className="text-xs font-bold text-ink-primary truncate mt-0.5">
                    {focusedStandaloneItem.item.title}
                  </h4>
                </div>
                {onClearFocusedCommentItem && (
                  <button
                    type="button"
                    onClick={onClearFocusedCommentItem}
                    className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                    title="Đóng"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {(commentsByItemId[focusedStandaloneItem.item.id] || []).length === 0 ? (
                  <p className="text-[11.5px] text-slate-400 italic">
                    Chưa có bình luận nào cho hoạt động này.
                  </p>
                ) : (
                  (commentsByItemId[focusedStandaloneItem.item.id] || []).map((c) => {
                    const canDelete =
                      canInteract &&
                      (c.authorUserId === currentUserId || currentUserRole === 'ORGANIZER');
                    return (
                      <div
                        key={c.id}
                        className="flex items-start justify-between gap-2 bg-slate-50 rounded-xl px-2.5 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-slate-800 mr-1.5">{c.displayName}:</span>
                          <span className="text-slate-700 break-words">{c.content}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {c.authorUserId !== currentUserId && (
                            <button
                              type="button"
                              onClick={() =>
                                setReportingComment({
                                  id: c.id,
                                  label: c.content.slice(0, 60),
                                })
                              }
                              className="p-0.5 text-slate-400 hover:text-amber-600 cursor-pointer"
                              title="Báo cáo bình luận"
                            >
                              <Flag className="h-3 w-3" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() =>
                                void onDeleteComment(
                                  focusedStandaloneItem.item.id,
                                  c.id,
                                  c.version
                                )
                              }
                              className="p-0.5 text-slate-400 hover:text-red-500 cursor-pointer"
                              title="Xóa bình luận"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {canInteract && (
                <form onSubmit={handleSendFocusedComment} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={focusedCommentText}
                    onChange={(e) => setFocusedCommentText(e.target.value)}
                    placeholder="Viết bình luận cho hoạt động này..."
                    className="flex-1 text-xs px-3 py-2 rounded-xl border border-border-default bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                  <button
                    type="submit"
                    disabled={isSendingFocusedComment || !focusedCommentText.trim()}
                    className="p-2 rounded-xl bg-primary hover:bg-primary-hover text-white disabled:opacity-50 cursor-pointer transition-colors"
                    title="Gửi bình luận"
                  >
                    {isSendingFocusedComment ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Smart Dropzone (for Organizer & Member only) */}
          {canInteract && (
            <SmartDropzone
              onDropPlace={onDropPlace}
              onOpenCreatePoll={onOpenCreatePoll}
            />
          )}

          {isViewer && (
            <div className="bg-slate-100/80 border border-slate-200 rounded-xl px-3 py-2 text-[11.5px] text-slate-600">
              Bạn đang ở chế độ <strong>Chỉ xem</strong> — không thể đề xuất địa điểm, bỏ phiếu hoặc bình luận.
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
              <Loader2 className="h-5 w-5 animate-spin text-ink-primary" />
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
                  : 'Hãy tìm kiếm địa điểm ở hoạt động bên trái hoặc kéo thả vào vùng đề xuất bình chọn để mở bình chọn cho cả nhóm.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {pendingCards.map((card) => (
                <div key={card.vote.id} id={`vote-card-item-${card.item.id}`}>
                  <VotingCard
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
                </div>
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
        </>
      )}

      {/* Tab Content: Map Canvas */}
      {activeTab === 'map' && (
        <div className="flex-1 min-h-0 flex flex-col relative">
          <InteractiveMapPreview
            tripId={tripId}
            currentDay={currentDay}
            allDays={allDays}
            placesById={placesById}
            defaultCenter={defaultCenter}
            mapStyle={mapStyle}
            vehicle={vehicle}
            onVehicleChange={onVehicleChange}
            routeData={routeData}
            isRouteLoading={isRouteLoading}
            isRouteError={isRouteError}
            topRightActions={mapFloatingActions}
            {...{
              routeError,
              onRetryRoute,
              previewPlace,
              onClearPreview,
              onExplorePlaces,
              onReloadPlaces,
              inspectedFoodSuggestion,
              onCloseInspectedFoodSuggestion,
              previewSearchPlace,
              onClosePreviewSearchPlace,
              onProposeSearchPlace,
              onQuickAddFoodSuggestion,
              onProposeFoodSuggestionToVote,
              attachingSuggestionKey,
              canWriteItinerary,
              onClearSelectedItem,
              onOpenItemComments,
            }}
            selectedItemId={selectedItemId}
            onSelectItem={onSelectItem}
          />

          {canInteract && isGlobalDraggingPlace && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'copy';
                if (!isOverMapDropzone) setIsOverMapDropzone(true);
              }}
              onDragLeave={() => setIsOverMapDropzone(false)}
              onDrop={handleMapDrop}
              className={`absolute inset-3 z-[500] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center p-6 backdrop-blur-sm transition-all ${
                isOverMapDropzone
                  ? 'border-secondary bg-secondary-soft/80 ring-4 ring-secondary/20 scale-[1.01]'
                  : 'border-slate-300 bg-white/85'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 transition-colors pointer-events-none ${
                  isOverMapDropzone
                    ? 'bg-secondary text-white'
                    : 'bg-slate-200/80 text-slate-500'
                }`}
              >
                <MapPin className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-bold text-ink-primary pointer-events-none">
                {isOverMapDropzone
                  ? 'Thả để mở bình chọn nhóm'
                  : 'Kéo thả địa điểm vào đây để đề xuất bình chọn'}
              </p>
              <p className="text-xs text-ink-secondary mt-1 pointer-events-none">
                Không làm ảnh hưởng tới thứ tự lịch trình bên trái
              </p>
            </div>
          )}
        </div>
      )}

      <ReportModal
        isOpen={Boolean(reportingComment)}
        onClose={() => setReportingComment(null)}
        targetType="COMMENT"
        targetId={reportingComment?.id ?? ''}
        targetLabel={reportingComment?.label}
      />
    </section>
  );
};
