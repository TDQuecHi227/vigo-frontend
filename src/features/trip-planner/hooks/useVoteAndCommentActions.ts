import { useState, useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { placeApi } from '@/features/place/api/placeApi';
import { placeKeys, resolvedPlaceOptions } from '@/features/place/hooks/usePlaceSearch';
import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import type { TripRole } from '@/features/trip/types/trip.types';
import { voteApi, extractVoteErrorMessage } from '../api/voteApi';
import { commentApi } from '../api/commentApi';
import type { ItineraryDay, ItineraryItemResponse } from '../types/planner.types';
import type { CommentResponse, VoteResponse } from '../types/vote.types';

interface UseVoteAndCommentActionsParams {
  tripId: string;
  days: ItineraryDay[];
  setDays: Dispatch<SetStateAction<ItineraryDay[]>>;
  votesByItemId: Record<string, VoteResponse[]>;
  placesByIdRef: MutableRefObject<Record<string, ResolvedPlaceResponse>>;
  currentUserRole?: TripRole;
  registerPlace: (place: ResolvedPlaceResponse) => void;
  ensurePlacesLoaded: (placeIds: string[]) => Promise<void>;
  refreshItemVotes: (itemId: string) => Promise<VoteResponse[]>;
  refreshItemComments: (itemId: string) => Promise<CommentResponse[]>;
  loadItinerary: (showLoader?: boolean) => Promise<ItineraryDay[]>;
}

export function useVoteAndCommentActions({
  tripId,
  days,
  setDays,
  votesByItemId,
  placesByIdRef,
  currentUserRole,
  registerPlace,
  ensurePlacesLoaded,
  refreshItemVotes,
  refreshItemComments,
  loadItinerary,
}: UseVoteAndCommentActionsParams) {
  const queryClient = useQueryClient();
  const [busyVoteId, setBusyVoteId] = useState<string | null>(null);

  const handleProposePlaceToVote = useCallback(
    async (
      itemId: string,
      placeInput: {
        placeId?: string;
        externalPlaceId?: string;
        name: string;
        expiresAt?: string;
        runoffDurationSeconds?: number;
        comment?: string;
      }
    ) => {
      if (!tripId || !itemId) return;
      if (currentUserRole === 'VIEWER') {
        toast.error('Bạn chỉ có quyền xem chuyến đi này.');
        return;
      }
      if (!placeInput.placeId && !placeInput.externalPlaceId) {
        toast.error('Vui lòng chọn địa điểm hợp lệ từ danh sách tìm kiếm.');
        return;
      }

      const targetItem = days
        .flatMap((d) => d.items || [])
        .find((it) => it.id === itemId);
      if (!targetItem) {
        toast.error('Không tìm thấy hoạt động trong lịch trình.');
        return;
      }

      try {
        const resolved = placeInput.placeId
          ? placesByIdRef.current[placeInput.placeId] ||
            (await queryClient.fetchQuery({
              queryKey: placeKeys.detail(placeInput.placeId),
              queryFn: ({ signal }) => placeApi.getPlaceById(placeInput.placeId!, signal),
              staleTime: 300_000,
              retry: false,
            }))
          : await queryClient.fetchQuery(resolvedPlaceOptions(placeInput.externalPlaceId!));
        registerPlace(resolved);

        const history =
          votesByItemId[itemId] || (await voteApi.listItemVotes(tripId, itemId));
        const pendingVote = history.find((v) => v.resolutionState === 'PENDING');
        const defaultExpiresAt =
          placeInput.expiresAt ||
          new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
        const runoffSeconds = placeInput.runoffDurationSeconds ?? 1800;

        if (pendingVote) {
          if (pendingVote.status !== 'OPEN') {
            toast.warning(
              'Cuộc bình chọn đã đóng nhận địa điểm mới. Vui lòng tổng kết hoặc chốt ở cột Thảo luận.'
            );
            return;
          }
          if (pendingVote.options.some((o) => o.placeId === resolved.id)) {
            toast.info(`"${resolved.name}" đã có trong cuộc bình chọn hiện tại.`);
            return;
          }
          await voteApi.addVoteOption(tripId, itemId, {
            placeId: resolved.id,
            expectedVersion: pendingVote.version,
          });
          toast.success(`Đã thêm "${resolved.name}" vào bình chọn!`);
        } else if (targetItem.placeId) {
          if (currentUserRole !== 'ORGANIZER') {
            toast.error('Chỉ Trưởng nhóm mới có quyền mở bình chọn đổi địa điểm.');
            return;
          }
          await voteApi.createReplacementVote(tripId, itemId, {
            placeIds: [resolved.id],
            expiresAt: defaultExpiresAt,
            expectedItemVersion: targetItem.version || 1,
            runoffDurationSeconds: runoffSeconds,
          });
          toast.success(`Đã mở bình chọn đổi sang "${resolved.name}"!`);
        } else {
          await voteApi.addVoteOption(tripId, itemId, {
            placeId: resolved.id,
            expiresAt: defaultExpiresAt,
            runoffDurationSeconds: runoffSeconds,
          });
          toast.success(`Đã mở bình chọn với "${resolved.name}"!`, {
            description: 'Các thành viên có thể bỏ phiếu ở cột Thảo luận bên phải.',
          });
        }

        await refreshItemVotes(itemId);

        const trimmedComment = placeInput.comment?.trim();
        if (trimmedComment) {
          try {
            const content = `[${resolved.name}] ${trimmedComment}`.slice(0, 2000);
            await commentApi.createComment(tripId, itemId, { content });
            await refreshItemComments(itemId);
          } catch (commentErr) {
            const parsedCommentErr = extractVoteErrorMessage(
              commentErr,
              'Đã thêm địa điểm vào bình chọn nhưng chưa gửi được bình luận.'
            );
            toast.warning(parsedCommentErr.message);
          }
        }
      } catch (err) {
        const parsed = extractVoteErrorMessage(
          err,
          'Không thể đề xuất địa điểm vào bình chọn.'
        );
        toast.error(parsed.message);
        if (parsed.status === 409) {
          await Promise.all([refreshItemVotes(itemId), loadItinerary(false)]);
        }
      }
    },
    [
      tripId,
      days,
      votesByItemId,
      placesByIdRef,
      queryClient,
      currentUserRole,
      registerPlace,
      refreshItemVotes,
      refreshItemComments,
      loadItinerary,
    ]
  );

  const runVoteAction = async (
    vote: VoteResponse,
    action: () => Promise<void>,
    fallbackMessage: string
  ) => {
    setBusyVoteId(vote.id);
    try {
      await action();
    } catch (err) {
      const parsed = extractVoteErrorMessage(err, fallbackMessage);
      toast.error(parsed.message);
      if (parsed.status === 409) {
        await refreshItemVotes(vote.itemId);
      }
    } finally {
      setBusyVoteId(null);
    }
  };

  const handleCastBallot = (vote: VoteResponse, optionId: string) =>
    runVoteAction(
      vote,
      async () => {
        await voteApi.castBallot(tripId, vote.id, {
          optionId,
          expectedVersion: vote.version,
        });
        await refreshItemVotes(vote.itemId);
        toast.success('Đã ghi nhận phiếu bầu của bạn!');
      },
      'Không thể bỏ phiếu.'
    );

  const handleWithdrawBallot = (vote: VoteResponse) =>
    runVoteAction(
      vote,
      async () => {
        await voteApi.withdrawBallot(tripId, vote.id, vote.version);
        await refreshItemVotes(vote.itemId);
        toast.info('Đã rút phiếu bầu');
      },
      'Không thể rút phiếu.'
    );

  const handleCloseVote = (vote: VoteResponse) =>
    runVoteAction(
      vote,
      async () => {
        const updated = await voteApi.closeVote(tripId, vote.id, {
          expectedVersion: vote.version,
        });
        await refreshItemVotes(vote.itemId);
        if (updated.resolutionState === 'SUPERSEDED' && updated.nextVoteId) {
          toast.info('Kết quả hòa! Hệ thống đã tự động mở vòng bình chọn phụ.');
        } else {
          toast.success('Đã đóng cuộc bình chọn');
        }
      },
      'Không thể đóng cuộc bình chọn.'
    );

  const handleConfirmVote = async (
    vote: VoteResponse,
    item: ItineraryItemResponse,
    optionId: string
  ) => {
    setBusyVoteId(vote.id);
    try {
      const res = await voteApi.confirmVote(tripId, vote.id, {
        expectedVersion: vote.version,
        expectedItemVersion: item.version || 1,
        optionId,
      });

      await ensurePlacesLoaded([res.item.placeId]);
      setDays((prevDays) =>
        prevDays.map((d) => ({
          ...d,
          items: (d.items || []).map((it) =>
            it.id === res.item.itemId
              ? { ...it, placeId: res.item.placeId, version: res.item.version }
              : it
          ),
        }))
      );

      await Promise.all([refreshItemVotes(vote.itemId), loadItinerary(false)]);
      toast.success('Đã chốt địa điểm và lưu vào lịch trình!');
    } catch (err) {
      const parsed = extractVoteErrorMessage(err, 'Không thể chốt địa điểm.');
      toast.error(parsed.message);
      if (parsed.status === 409) {
        await Promise.all([refreshItemVotes(vote.itemId), loadItinerary(false)]);
      }
    } finally {
      setBusyVoteId(null);
    }
  };

  const handleReopenVote = (vote: VoteResponse, expiresAtIso: string) =>
    runVoteAction(
      vote,
      async () => {
        await voteApi.reopenVote(tripId, vote.id, {
          expectedVersion: vote.version,
          expiresAt: expiresAtIso,
        });
        await refreshItemVotes(vote.itemId);
        toast.success('Đã mở lại cuộc bình chọn!');
      },
      'Không thể mở lại bình chọn.'
    );

  const handleCancelVote = (vote: VoteResponse) =>
    runVoteAction(
      vote,
      async () => {
        await voteApi.cancelVote(tripId, vote.id, {
          expectedVersion: vote.version,
        });
        await refreshItemVotes(vote.itemId);
        toast.info('Đã hủy cuộc bình chọn');
      },
      'Không thể hủy bình chọn.'
    );

  const handleUpdateDeadline = (vote: VoteResponse, expiresAtIso: string) =>
    runVoteAction(
      vote,
      async () => {
        await voteApi.updateDeadline(tripId, vote.id, {
          expectedVersion: vote.version,
          expiresAt: expiresAtIso,
        });
        await refreshItemVotes(vote.itemId);
        toast.success('Đã cập nhật hạn chót bình chọn');
      },
      'Không thể cập nhật hạn chót.'
    );

  const handleCreateComment = async (itemId: string, content: string) => {
    if (!tripId || !itemId) return;
    try {
      await commentApi.createComment(tripId, itemId, { content });
      await refreshItemComments(itemId);
    } catch (err) {
      const parsed = extractVoteErrorMessage(err, 'Không thể gửi bình luận.');
      toast.error(parsed.message);
      throw err;
    }
  };

  const handleUpdateComment = async (
    itemId: string,
    commentId: string,
    content: string,
    expectedVersion: number
  ) => {
    if (!tripId || !itemId) return;
    try {
      await commentApi.updateComment(tripId, commentId, {
        content,
        expectedVersion,
      });
      await refreshItemComments(itemId);
    } catch (err) {
      const parsed = extractVoteErrorMessage(err, 'Không thể cập nhật bình luận.');
      toast.error(parsed.message);
      if (parsed.status === 409) {
        await refreshItemComments(itemId);
      }
      throw err;
    }
  };

  const handleDeleteComment = async (
    itemId: string,
    commentId: string,
    expectedVersion: number
  ) => {
    if (!tripId || !itemId) return;
    try {
      await commentApi.deleteComment(tripId, commentId, expectedVersion);
      await refreshItemComments(itemId);
      toast.info('Đã xóa bình luận');
    } catch (err) {
      const parsed = extractVoteErrorMessage(err, 'Không thể xóa bình luận.');
      toast.error(parsed.message);
      if (parsed.status === 409) {
        await refreshItemComments(itemId);
      }
      throw err;
    }
  };

  return {
    busyVoteId,
    handleProposePlaceToVote,
    handleCastBallot,
    handleWithdrawBallot,
    handleCloseVote,
    handleConfirmVote,
    handleReopenVote,
    handleCancelVote,
    handleUpdateDeadline,
    handleCreateComment,
    handleUpdateComment,
    handleDeleteComment,
  };
}
