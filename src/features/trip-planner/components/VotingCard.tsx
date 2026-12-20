import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  RotateCcw,
  XCircle,
  Loader2,
  CalendarClock,
  Send,
  Pencil,
  Trash2,
  Flag,
} from 'lucide-react';
import { ReportModal } from '@/features/moderation/components/ReportModal';
import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import type { TripRole } from '@/features/trip/types/trip.types';
import type { ItineraryItemResponse } from '../types/planner.types';
import type {
  CommentResponse,
  VoteCardViewModel,
  VoteResponse,
} from '../types/vote.types';
import { formatCategoryLabel, getCategoryImage } from '../utils/placeHelpers';

interface VotingCardProps {
  card: VoteCardViewModel;
  placesById: Record<string, ResolvedPlaceResponse>;
  comments: CommentResponse[];
  currentUserId?: string;
  currentUserRole?: TripRole;
  isBusy?: boolean;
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

function toDatetimeLocalValue(iso?: string): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 24 * 60 * 60 * 1000);
  if (Number.isNaN(date.getTime())) {
    const fallback = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return toDatetimeLocalValue(fallback.toISOString());
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function formatDeadlineDisplay(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getStatusBadge(vote: VoteResponse): {
  label: string;
  className: string;
} {
  if (vote.resolutionState === 'CONFIRMED') {
    return {
      label: 'Đã chốt',
      className: 'text-success',
    };
  }
  if (vote.resolutionState === 'CANCELLED') {
    return {
      label: 'Đã hủy',
      className: 'text-ink-secondary',
    };
  }
  switch (vote.nextAction) {
    case 'VOTING':
      return {
        label: vote.roundNumber > 1 ? `Vòng ${vote.roundNumber} • Đang bình chọn` : 'Đang bình chọn',
        className: 'text-secondary-hover',
      };
    case 'AWAITING_RESOLUTION':
      return {
        label: 'Chờ tổng kết',
        className: 'text-link-blue',
      };
    case 'CONFIRM_TOP_OPTION':
      return {
        label: 'Chờ chốt địa điểm',
        className: 'text-success',
      };
    case 'ORGANIZER_CHOOSE_TIED_OPTION':
      return {
        label: 'Hòa phiếu • Chờ chốt',
        className: 'text-ink-primary',
      };
    case 'ORGANIZER_CHOOSE_OPTION':
    case 'ORGANIZER_CHOOSE_OR_CANCEL':
      return {
        label: '0 phiếu • Chờ quyết định',
        className: 'text-ink-primary',
      };
    case 'REOPEN_ONCE':
      return {
        label: '0 phiếu • Có thể mở lại',
        className: 'text-ink-secondary',
      };
    default:
      return {
        label: 'Đang xử lý',
        className: 'text-ink-secondary',
      };
  }
}

export const VotingCard: React.FC<VotingCardProps> = ({
  card,
  placesById,
  comments,
  currentUserId,
  currentUserRole,
  isBusy = false,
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
  const { vote, item, dayLabel } = card;
  const isOrganizer = currentUserRole === 'ORGANIZER';
  const canVote = currentUserRole === 'ORGANIZER' || currentUserRole === 'MEMBER';
  const canManagePollLifecycle = canVote && (isOrganizer || currentUserId === vote.createdByUserId);

  const isVotingOpen =
    vote.resolutionState === 'PENDING' &&
    vote.status === 'OPEN' &&
    vote.nextAction === 'VOTING';

  const isConfirmAction =
    vote.resolutionState === 'PENDING' &&
    vote.status === 'CLOSED' &&
    (vote.nextAction === 'CONFIRM_TOP_OPTION' ||
      vote.nextAction === 'ORGANIZER_CHOOSE_TIED_OPTION' ||
      vote.nextAction === 'ORGANIZER_CHOOSE_OPTION' ||
      vote.nextAction === 'ORGANIZER_CHOOSE_OR_CANCEL');

  const eligibleOptionIds = useMemo(() => {
    if (!isConfirmAction || vote.options.length === 0) {
      return [] as string[];
    }
    const maxVotes = Math.max(0, ...vote.options.map((o) => o.voteCount));
    const leaders = vote.options.filter((o) => o.voteCount === maxVotes).map((o) => o.id);

    if (vote.nextAction === 'CONFIRM_TOP_OPTION') {
      return leaders.length === 1 ? [leaders[0]] : [];
    }
    if (vote.nextAction === 'ORGANIZER_CHOOSE_TIED_OPTION') {
      return leaders;
    }
    return vote.options.map((o) => o.id);
  }, [isConfirmAction, vote.nextAction, vote.options]);

  const [selectedConfirmOptionId, setSelectedConfirmOptionId] = useState<string>('');
  const [showDeadlineEditor, setShowDeadlineEditor] = useState(false);
  const [deadlineInput, setDeadlineInput] = useState(() =>
    toDatetimeLocalValue(vote.expiresAt)
  );
  const [reopenInput, setReopenInput] = useState(() =>
    toDatetimeLocalValue(new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString())
  );
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [busyCommentId, setBusyCommentId] = useState<string | null>(null);
  const [confirmingDeleteCommentId, setConfirmingDeleteCommentId] = useState<string | null>(null);
  const [reportingComment, setReportingComment] = useState<{
    id: string;
    label: string;
  } | null>(null);

  const effectiveConfirmOptionId = eligibleOptionIds.includes(selectedConfirmOptionId)
    ? selectedConfirmOptionId
    : eligibleOptionIds[0] || '';

  const statusBadge = getStatusBadge(vote);
  const isConfirmed = vote.resolutionState === 'CONFIRMED';

  const handleToggleDeadlineEditor = () => {
    setDeadlineInput(toDatetimeLocalValue(vote.expiresAt));
    setShowDeadlineEditor((prev) => !prev);
  };

  const handleSaveDeadline = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = new Date(deadlineInput);
    if (Number.isNaN(parsed.getTime())) return;
    await onUpdateDeadline(vote, parsed.toISOString());
    setShowDeadlineEditor(false);
  };

  const handleReopenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = new Date(reopenInput);
    if (Number.isNaN(parsed.getTime())) return;
    await onReopenVote(vote, parsed.toISOString());
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newComment.trim();
    if (!trimmed || isSubmittingComment) return;
    setIsSubmittingComment(true);
    try {
      await onCreateComment(item.id, trimmed);
      setNewComment('');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleSaveCommentEdit = async (c: CommentResponse) => {
    const trimmed = editingCommentText.trim();
    if (!trimmed || busyCommentId) return;
    setBusyCommentId(c.id);
    try {
      await onUpdateComment(item.id, c.id, trimmed, c.version);
      setEditingCommentId(null);
      setEditingCommentText('');
    } finally {
      setBusyCommentId(null);
    }
  };

  const handleDeleteCommentClick = async (c: CommentResponse) => {
    if (busyCommentId) return;
    setBusyCommentId(c.id);
    try {
      await onDeleteComment(item.id, c.id, c.version);
    } finally {
      setBusyCommentId(null);
    }
  };

  return (
    <div
      className={`bg-white border rounded-2xl p-4 shadow-sm space-y-3 transition-all select-none ${isConfirmed
        ? 'border-emerald-200/90 bg-emerald-50/15'
        : 'border-slate-200 hover:border-slate-300'
        }`}
    >
      {/* Header: Activity info + Status badge */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="text-[13.5px] font-bold text-slate-900 truncate">
              {item.title}
            </h3>
            {item.placeId && !isConfirmed && (
              <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200/70 px-1.5 py-0.5 rounded">
                Đổi địa điểm
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 flex-wrap">
            <span>{dayLabel}</span>
            {item.startTime && (
              <>
                <span className="text-slate-300">•</span>
                <span className="font-semibold text-slate-700">
                  {item.startTime}
                  {item.endTime ? ` - ${item.endTime}` : ''}
                </span>
              </>
            )}
            {vote.expiresAt && !isConfirmed && (
              <>
                <span className="text-slate-300">•</span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Clock className="h-3 w-3 text-slate-400" />
                  Hạn: {formatDeadlineDisplay(vote.expiresAt)}
                </span>
              </>
            )}
          </div>
        </div>

        <span
          className={`text-[12.5px] font-bold shrink-0 ${statusBadge.className}`}
        >
          {statusBadge.label}
        </span>
      </div>

      {/* Options list */}
      <div className="space-y-2">
        {vote.options.map((opt) => {
          const place = placesById[opt.placeId];
          const placeName = place?.name || 'Đang tải địa điểm...';
          const placeAddress = place?.address || '';
          const placeImg = place?.imageUrl || getCategoryImage(place?.categories);
          const categoryLabel = place?.categories?.length
            ? formatCategoryLabel(place.categories)
            : '';

          const percent =
            vote.totalBallots > 0
              ? Math.round((opt.voteCount / vote.totalBallots) * 100)
              : 0;
          const isMyVote = vote.myOptionId === opt.id;
          const isSelectedWinning = isConfirmed && vote.selectedOptionId === opt.id;
          const isEligibleForConfirm =
            isOrganizer && isConfirmAction && eligibleOptionIds.includes(opt.id);
          const isChosenForConfirm =
            isEligibleForConfirm && effectiveConfirmOptionId === opt.id;

          const canClickOption =
            !isBusy && ((isVotingOpen && canVote) || isEligibleForConfirm);

          const handleOptionClick = () => {
            if (!canClickOption) return;
            if (isVotingOpen && canVote) {
              if (isMyVote) {
                void onWithdrawBallot(vote);
              } else {
                void onCastBallot(vote, opt.id);
              }
            } else if (isEligibleForConfirm) {
              setSelectedConfirmOptionId(opt.id);
            }
          };

          return (
            <button
              key={opt.id}
              type="button"
              disabled={!canClickOption}
              onClick={handleOptionClick}
              className={`group w-full flex items-center gap-2.5 text-left rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/50 ${canClickOption ? 'cursor-pointer' : 'cursor-default'}`}
            >
              {/* Zalo-style circular checkbox on the left outside the option card */}
              <span
                aria-hidden="true"
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border-2 transition-all ${isSelectedWinning || isChosenForConfirm
                  ? 'bg-success border-emerald-500 text-white shadow-sm'
                  : isMyVote
                    ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                    : canClickOption
                      ? 'bg-white border-slate-300 group-hover:border-blue-500'
                      : 'bg-slate-100 border-slate-300/80'
                  }`}
              >
                {(isMyVote || isSelectedWinning || isChosenForConfirm) && (
                  <Check className="h-3 w-3 stroke-[3]" />
                )}
              </span>

              {/* Option card in the middle */}
              <div
                className={`flex-1 min-w-0 rounded-xl p-2.5 border transition-all relative overflow-hidden ${isSelectedWinning
                  ? 'border-emerald-400 bg-emerald-50/70 ring-1 ring-emerald-300'
                  : canClickOption
                    ? 'border-slate-200 bg-slate-50/60 group-hover:bg-white group-hover:border-slate-300'
                    : 'border-slate-200/80 bg-slate-50/40'
                  }`}
              >
                {/* Progress bar background */}
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-300 pointer-events-none ${isSelectedWinning
                    ? 'bg-emerald-200/35'
                    : 'bg-slate-200/45'
                    }`}
                  style={{ width: `${percent}%` }}
                />

                <div className="relative flex items-center gap-2.5">
                  <img
                    src={placeImg}
                    alt={placeName}
                    className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-200/70 bg-slate-100"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-bold text-slate-900 truncate">
                        {placeName}
                      </span>

                      {isSelectedWinning && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded shrink-0">
                          <CheckCircle2 className="h-3 w-3" />
                          Đã chốt
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-500 truncate mt-0.5 flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {categoryLabel ? `${categoryLabel} • ` : ''}
                        {placeAddress || 'Đang tải địa chỉ...'}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Vote count on the right outside the option card */}
              <span
                className="w-6 text-right text-[15px] font-bold text-slate-900 tabular-nums shrink-0"
                title={`${opt.voteCount} người bình chọn`}
              >
                {opt.voteCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Inline Comments Section */}
      <div className="pt-2 border-t border-slate-100 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
          <span>Bình luận ({comments.length})</span>
        </div>

        {comments.length > 0 && (
          <div className="space-y-1.5 max-h-44 overflow-y-auto no-scrollbar pr-0.5">
            {comments.map((c) => {
              const isAuthor = Boolean(currentUserId && c.authorUserId === currentUserId);
              const canEditComment = canVote && isAuthor;
              const canDelete = canVote && (isAuthor || isOrganizer);
              const isEditing = editingCommentId === c.id;
              const isCommentBusy = busyCommentId === c.id;

              return (
                <div
                  key={c.id}
                  className="bg-slate-50/90 border border-slate-200/60 rounded-xl px-2.5 py-2 text-[11.5px] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold text-slate-800 truncate">
                        {c.displayName}
                      </span>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {formatDeadlineDisplay(c.createdAt)}
                      </span>
                    </div>

                    {!isEditing && (!isAuthor || canEditComment || canDelete) && (
                      <div className="flex items-center gap-1 shrink-0">
                        {!isAuthor && (
                          <button
                            type="button"
                            onClick={() =>
                              setReportingComment({
                                id: c.id,
                                label: c.content.slice(0, 60),
                              })
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-amber-50 hover:text-amber-600 transition-colors cursor-pointer"
                            title="Báo cáo bình luận"
                            aria-label="Báo cáo bình luận"
                          >
                            <Flag className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canEditComment && (
                          <button
                            type="button"
                            disabled={isCommentBusy}
                            onClick={() => {
                              setConfirmingDeleteCommentId(null);
                              setEditingCommentId(c.id);
                              setEditingCommentText(c.content);
                            }}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                            title="Sửa bình luận"
                            aria-label="Sửa bình luận"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canDelete && confirmingDeleteCommentId === c.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isCommentBusy}
                              onClick={() => {
                                setConfirmingDeleteCommentId(null);
                                void handleDeleteCommentClick(c);
                              }}
                              className="inline-flex h-8 items-center justify-center rounded-lg bg-rose-600 px-2.5 text-[11px] font-bold text-white hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              Xóa?
                            </button>
                            <button
                              type="button"
                              disabled={isCommentBusy}
                              onClick={() => setConfirmingDeleteCommentId(null)}
                              className="inline-flex h-8 items-center justify-center rounded-lg px-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : canDelete ? (
                          <button
                            type="button"
                            disabled={isCommentBusy}
                            onClick={() => setConfirmingDeleteCommentId(c.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer disabled:opacity-50"
                            title="Xóa bình luận"
                            aria-label="Xóa bình luận"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <input
                        type="text"
                        value={editingCommentText}
                        onChange={(e) => setEditingCommentText(e.target.value)}
                        maxLength={2000}
                        className="flex-1 bg-white border border-slate-200 rounded-lg px-2 py-1 text-[11.5px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                      <button
                        type="button"
                        disabled={isCommentBusy || !editingCommentText.trim()}
                        onClick={() => void handleSaveCommentEdit(c)}
                        className="text-[11px] font-bold bg-slate-900 text-white px-2 py-1 rounded-lg hover:bg-black cursor-pointer disabled:opacity-50"
                      >
                        Lưu
                      </button>
                      <button
                        type="button"
                        disabled={isCommentBusy}
                        onClick={() => {
                          setEditingCommentId(null);
                          setEditingCommentText('');
                        }}
                        className="text-[11px] text-slate-500 hover:text-slate-700 px-1 py-1 cursor-pointer"
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <p className="text-slate-700 leading-relaxed break-words">
                      {c.content}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {canVote && (
          <form onSubmit={handleSubmitComment} className="flex items-center gap-1.5">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              maxLength={2000}
              placeholder="Thêm bình luận (VD: Ở đây giá rẻ mà ngon)..."
              className="flex-1 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11.5px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <button
              type="submit"
              disabled={isSubmittingComment || !newComment.trim()}
              className="p-1.5 rounded-xl bg-secondary hover:bg-secondary-hover text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              title="Gửi bình luận"
            >
              {isSubmittingComment ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </button>
          </form>
        )}
      </div>

      {/* Inline Deadline Editor */}
      {showDeadlineEditor && isVotingOpen && canManagePollLifecycle && (
        <form
          onSubmit={handleSaveDeadline}
          className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 flex items-center gap-2"
        >
          <input
            type="datetime-local"
            value={deadlineInput}
            onChange={(e) => setDeadlineInput(e.target.value)}
            required
            className="flex-1 text-xs bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          <button
            type="submit"
            disabled={isBusy}
            className="text-[11px] font-bold bg-primary text-white px-2.5 py-1.5 rounded-lg hover:bg-primary-hover cursor-pointer disabled:opacity-50"
          >
            Lưu
          </button>
          <button
            type="button"
            onClick={() => setShowDeadlineEditor(false)}
            className="text-[11px] font-medium text-slate-500 hover:text-slate-700 px-1.5 py-1 cursor-pointer"
          >
            Hủy
          </button>
        </form>
      )}

      {/* Footer Actions by State */}
      {isVotingOpen && (
        <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
          <span className="text-slate-500">
            Tổng: <strong className="text-slate-700">{vote.totalBallots}</strong> phiếu
            {vote.myOptionId && canVote ? ' • Bấm lại lựa chọn để rút phiếu' : ''}
          </span>

          <div className="flex items-center gap-1.5">
            {canManagePollLifecycle && (
              <button
                type="button"
                disabled={isBusy}
                onClick={handleToggleDeadlineEditor}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 px-2 py-1 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                <CalendarClock className="h-3 w-3" />
                <span>Đổi hạn</span>
              </button>
            )}
            {canManagePollLifecycle && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onCloseVote(vote)}
                className="inline-flex items-center gap-1 font-bold text-white bg-slate-900 hover:bg-black px-2.5 py-1 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {isBusy ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : null}
                <span>Đóng bình chọn</span>
              </button>
            )}
          </div>
        </div>
      )}

      {vote.resolutionState === 'PENDING' && vote.nextAction === 'AWAITING_RESOLUTION' && (
        <div className="pt-1">
          {canManagePollLifecycle ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void onCloseVote(vote)}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[12px] font-bold bg-secondary hover:bg-secondary-hover text-white transition-all cursor-pointer disabled:opacity-50"
            >
              {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Tổng kết kết quả bình chọn</span>
            </button>
          ) : (
            <p className="text-[11px] text-slate-500 text-center bg-slate-50 py-1.5 rounded-lg">
              Đã hết giờ bình chọn • Chờ Trưởng nhóm hoặc người tạo tổng kết kết quả
            </p>
          )}
        </div>
      )}

      {isConfirmAction && (
        <div className="pt-1 space-y-2">
          {isOrganizer || (vote.nextAction === 'ORGANIZER_CHOOSE_OR_CANCEL' && canManagePollLifecycle) ? (
            <div className="flex items-center gap-2">
              {isOrganizer && (
                <button
                  type="button"
                  disabled={isBusy || !effectiveConfirmOptionId}
                  onClick={() =>
                    void onConfirmVote(vote, item, effectiveConfirmOptionId)
                  }
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[12px] font-bold bg-primary hover:bg-primary-hover text-white transition-all shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  <span>Thêm địa điểm vào lịch trình</span>
                </button>
              )}

              {vote.nextAction === 'ORGANIZER_CHOOSE_OR_CANCEL' && canManagePollLifecycle && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void onCancelVote(vote)}
                  className="inline-flex items-center gap-1 py-2 px-3 rounded-xl text-[12px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Hủy</span>
                </button>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-slate-500 text-center bg-slate-50 py-1.5 rounded-lg">
              Chờ Trưởng nhóm chốt địa điểm vào lịch trình
            </p>
          )}
        </div>
      )}

      {vote.resolutionState === 'PENDING' && vote.nextAction === 'REOPEN_ONCE' && (
        <div className="pt-1">
          {canManagePollLifecycle ? (
            <form onSubmit={handleReopenSubmit} className="flex items-center gap-2">
              <input
                type="datetime-local"
                value={reopenInput}
                onChange={(e) => setReopenInput(e.target.value)}
                required
                className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-slate-800"
              />
              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex items-center gap-1 py-2 px-3 rounded-xl text-[12px] font-bold bg-secondary hover:bg-secondary-hover text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Mở lại bình chọn</span>
              </button>
            </form>
          ) : (
            <p className="text-[11px] text-slate-500 text-center bg-slate-50 py-1.5 rounded-lg">
              Chưa có phiếu nào • Chờ Trưởng nhóm mở lại bình chọn
            </p>
          )}
        </div>
      )}

      {isConfirmed && (
        <div className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-success-bg border border-success/30 text-[11.5px] font-semibold text-success">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Đã chốt và lưu vào lịch trình</span>
        </div>
      )}

      <ReportModal
        isOpen={Boolean(reportingComment)}
        onClose={() => setReportingComment(null)}
        targetType="COMMENT"
        targetId={reportingComment?.id ?? ''}
        targetLabel={reportingComment?.label}
      />
    </div>
  );
};
