import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { TRIP_KEYS } from '@/features/trip/hooks/useTrips';
import { FINANCE_KEYS } from '@/features/finance/hooks/useFinance';
import type { Expense } from '@/features/finance/types/finance.types';
import type { TripMemberResponse } from '@/features/trip/types/trip.types';
import { placeApi } from '@/features/place/api/placeApi';
import { placeKeys } from '@/features/place/hooks/usePlaceSearch';
import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import { useActivityLogSync } from '@/features/activity-log/hooks/useActivityLogs';
import { itineraryApi } from '../api/itineraryApi';
import { voteApi } from '../api/voteApi';
import { commentApi } from '../api/commentApi';
import { useTripEvents } from './useTripEvents';
import type { ItineraryDay } from '../types/planner.types';
import type {
  CommentResponse,
  TripEventPayload,
  VoteCardViewModel,
  VoteResponse,
} from '../types/vote.types';
import { formatDayDisplay } from '../utils/formatters';
import { extractCategoryFromNote } from '../utils/itineraryHelpers';

interface UseItineraryManagerParams {
  tripId: string;
  members: TripMemberResponse[];
  currentUserId?: string;
  tripExpenses?: Expense[];
  onClearSelectedItem?: (removedIds: string[]) => void;
}

export function useItineraryManager({
  tripId,
  members,
  currentUserId,
  tripExpenses,
  onClearSelectedItem,
}: UseItineraryManagerParams) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const syncActivityLogs = useActivityLogSync(tripId);

  const [days, setDays] = useState<ItineraryDay[]>([]);
  const [selectedDayId, setSelectedDayId] = useState<string>('');
  const [modalTargetDayId, setModalTargetDayId] = useState<string>('');
  const [isItineraryLoading, setIsItineraryLoading] = useState(true);

  const [votesByItemId, setVotesByItemId] = useState<Record<string, VoteResponse[]>>({});
  const [commentsByItemId, setCommentsByItemId] = useState<
    Record<string, CommentResponse[]>
  >({});
  const [placesById, setPlacesById] = useState<Record<string, ResolvedPlaceResponse>>({});
  const placesByIdRef = useRef<Record<string, ResolvedPlaceResponse>>({});
  const [isVotesLoading, setIsVotesLoading] = useState(false);

  useEffect(() => {
    placesByIdRef.current = placesById;
  }, [placesById]);

  const registerPlace = useCallback((place: ResolvedPlaceResponse) => {
    if (!place?.id) return;
    queryClient.setQueryData(placeKeys.detail(place.id), place);
    setPlacesById((prev) => {
      const next = { ...prev, [place.id]: place };
      placesByIdRef.current = next;
      return next;
    });
  }, [queryClient]);

  const ensurePlacesLoaded = useCallback(
    async (placeIds: string[]) => {
      const uniqueMissing = Array.from(new Set(placeIds)).filter(
        (id) => Boolean(id) && !placesByIdRef.current[id]
      );
      if (uniqueMissing.length === 0) return;

      const settled = await Promise.allSettled(
        uniqueMissing.map((id) =>
          queryClient.fetchQuery({
            queryKey: placeKeys.detail(id),
            queryFn: ({ signal }) => placeApi.getPlaceById(id, signal),
            staleTime: 300_000,
            retry: false,
          })
        )
      );

      const fetched: Record<string, ResolvedPlaceResponse> = {};
      settled.forEach((result) => {
        if (result.status === 'fulfilled' && result.value?.id) {
          fetched[result.value.id] = result.value;
        }
      });

      if (Object.keys(fetched).length > 0) {
        setPlacesById((prev) => {
          const next = { ...prev, ...fetched };
          placesByIdRef.current = next;
          return next;
        });
      }
    },
    [queryClient]
  );

  const refreshItemVotes = useCallback(
    async (itemId: string): Promise<VoteResponse[]> => {
      if (!tripId || !itemId) return [];
      const list = await voteApi.listItemVotes(tripId, itemId);
      setVotesByItemId((prev) => ({
        ...prev,
        [itemId]: list,
      }));
      const placeIds = list.flatMap((v) => v.options.map((o) => o.placeId));
      await ensurePlacesLoaded(placeIds);
      return list;
    },
    [tripId, ensurePlacesLoaded]
  );

  const refreshItemComments = useCallback(
    async (itemId: string): Promise<CommentResponse[]> => {
      if (!tripId || !itemId) return [];
      const list = await commentApi.listComments(tripId, itemId);
      setCommentsByItemId((prev) => ({
        ...prev,
        [itemId]: list,
      }));
      return list;
    },
    [tripId]
  );

  const loadItinerary = useCallback(
    async (showLoader = false) => {
      if (!tripId) return [];
      if (showLoader) setIsItineraryLoading(true);
      try {
        const res = await itineraryApi.getItinerary(tripId);
        if (res && res.days && res.days.length > 0) {
          const mappedDays: ItineraryDay[] = res.days.map((d, index) => ({
            ...d,
            dayNumber: d.dayNumber ?? index + 1,
            label: formatDayDisplay(d.date, d.dayNumber || index + 1),
            items: (d.items || []).map((it) => ({
              ...it,
              category: it.category || extractCategoryFromNote(it.note),
            })),
          }));
          setDays(mappedDays);
          setSelectedDayId((prev) =>
            prev && mappedDays.some((d) => d.id === prev) ? prev : mappedDays[0].id
          );
          setModalTargetDayId((prev) =>
            prev && mappedDays.some((d) => d.id === prev) ? prev : mappedDays[0].id
          );

          const confirmedPlaceIds = mappedDays
            .flatMap((d) => d.items || [])
            .map((it) => it.placeId)
            .filter((id): id is string => Boolean(id));
          void ensurePlacesLoaded(confirmedPlaceIds);

          return mappedDays;
        }
        setDays([]);
        return [];
      } finally {
        if (showLoader) setIsItineraryLoading(false);
      }
    },
    [tripId, ensurePlacesLoaded]
  );

  const loadAllVotes = useCallback(
    async (targetDays: ItineraryDay[]) => {
      if (!tripId) return;
      const allItems = targetDays.flatMap((d) => d.items || []);
      if (allItems.length === 0) {
        setVotesByItemId({});
        setCommentsByItemId({});
        return;
      }

      setIsVotesLoading(true);
      try {
        const [voteSettled, commentSettled] = await Promise.all([
          Promise.allSettled(
            allItems.map(async (item) => ({
              itemId: item.id,
              votes: await voteApi.listItemVotes(tripId, item.id),
            }))
          ),
          Promise.allSettled(
            allItems.map(async (item) => ({
              itemId: item.id,
              comments: await commentApi.listComments(tripId, item.id),
            }))
          ),
        ]);

        const nextMap: Record<string, VoteResponse[]> = {};
        const placeIdsToLoad: string[] = [];

        voteSettled.forEach((result) => {
          if (result.status === 'fulfilled') {
            nextMap[result.value.itemId] = result.value.votes;
            result.value.votes.forEach((v) => {
              v.options.forEach((o) => placeIdsToLoad.push(o.placeId));
            });
          }
        });

        const nextCommentsMap: Record<string, CommentResponse[]> = {};
        commentSettled.forEach((result) => {
          if (result.status === 'fulfilled') {
            nextCommentsMap[result.value.itemId] = result.value.comments;
          }
        });

        setVotesByItemId(nextMap);
        setCommentsByItemId(nextCommentsMap);
        await ensurePlacesLoaded(placeIdsToLoad);
      } finally {
        setIsVotesLoading(false);
      }
    },
    [tripId, ensurePlacesLoaded]
  );

  const handleDateRangeUpdated = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.detail(tripId) }),
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.all }),
    ]);
    const mappedDays = await loadItinerary(false);
    await loadAllVotes(mappedDays);
  }, [queryClient, tripId, loadItinerary, loadAllVotes]);

  // Fetch real itinerary and votes from backend
  useEffect(() => {
    if (!tripId) return;
    let active = true;

    void Promise.resolve()
      .then(() => loadItinerary(true))
      .then((mappedDays) => {
        if (active && mappedDays.length > 0) {
          return loadAllVotes(mappedDays);
        }
        return undefined;
      })
      .catch((err) => {
        if (active) {
          toast.error('Không thể tải lịch trình từ máy chủ');
          console.error(err);
        }
      });

    return () => {
      active = false;
    };
  }, [tripId, loadItinerary, loadAllVotes]);

  // Real-time SSE synchronization
  const handleTripEvent = useCallback(
    (event: TripEventPayload) => {
      syncActivityLogs(event);
      if (event.type === 'TRIP_UPDATED') {
        void queryClient.invalidateQueries({ queryKey: TRIP_KEYS.detail(tripId) });
        void queryClient.invalidateQueries({ queryKey: TRIP_KEYS.lists() });
        void queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.trip(tripId) });
      } else if (event.type === 'VOTE_UPDATED' && event.itemId) {
        void refreshItemVotes(event.itemId);
      } else if (
        (event.type === 'COMMENT_CREATED' ||
          event.type === 'COMMENT_UPDATED' ||
          event.type === 'COMMENT_DELETED') &&
        event.itemId
      ) {
        void refreshItemComments(event.itemId);
      } else if (event.type === 'FINANCE_UPDATED') {
        void queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.trip(tripId) });
      } else if (event.type === 'MEMBERSHIP_UPDATED') {
        const currentMember = members.find((m) => m.userId === currentUserId);
        if (
          currentUserId &&
          (event.entityId === currentUserId ||
            (currentMember && event.entityId === currentMember.id)) &&
          (event.action === 'MEMBER_REMOVED' || event.action === 'MEMBER_LEFT')
        ) {
          queryClient.removeQueries({ queryKey: TRIP_KEYS.detail(tripId) });
          void queryClient.invalidateQueries({ queryKey: TRIP_KEYS.lists() });
          toast.warning('Bạn không còn là thành viên của chuyến đi này.');
          navigate('/home', { replace: true });
          return;
        }
        void queryClient.invalidateQueries({ queryKey: TRIP_KEYS.members(tripId) });
        void queryClient.invalidateQueries({ queryKey: TRIP_KEYS.detail(tripId) });
        void queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.trip(tripId) });
        if (event.affectedItemIds && event.affectedItemIds.length > 0) {
          event.affectedItemIds.forEach((id) => {
            void refreshItemVotes(id);
            void refreshItemComments(id);
          });
        }
        void loadItinerary(false);
      } else if (event.type === 'ITINERARY_UPDATED') {
        void queryClient.invalidateQueries({ queryKey: ['itinerary-route', tripId] });
        if (event.action === 'DATES_CHANGED') {
          void handleDateRangeUpdated();
          return;
        }
        void loadItinerary(false);
        if (event.action === 'PLACE_CONFIRMED' && event.itemId) {
          void refreshItemVotes(event.itemId);
        } else if (event.action === 'ITEM_DELETED') {
          const removedIds = [
            ...(event.removedItemIds || []),
            ...(event.itemId ? [event.itemId] : []),
          ];
          if (removedIds.length > 0) {
            setVotesByItemId((prev) => {
              const next = { ...prev };
              removedIds.forEach((id) => delete next[id]);
              return next;
            });
            setCommentsByItemId((prev) => {
              const next = { ...prev };
              removedIds.forEach((id) => delete next[id]);
              return next;
            });
            onClearSelectedItem?.(removedIds);
          }
        }
      }
    },
    [
      queryClient,
      tripId,
      members,
      currentUserId,
      navigate,
      refreshItemVotes,
      refreshItemComments,
      loadItinerary,
      handleDateRangeUpdated,
      syncActivityLogs,
      onClearSelectedItem,
    ]
  );

  const handleSseAccessDenied = useCallback(() => {
    queryClient.removeQueries({ queryKey: TRIP_KEYS.detail(tripId) });
    void queryClient.invalidateQueries({ queryKey: TRIP_KEYS.lists() });
    toast.warning('Bạn không còn quyền truy cập chuyến đi này.');
    navigate('/home', { replace: true });
  }, [navigate, queryClient, tripId]);

  const handleSseReconnected = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: TRIP_KEYS.detail(tripId) });
    void queryClient.invalidateQueries({ queryKey: TRIP_KEYS.members(tripId) });
    void queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.trip(tripId) });
    void queryClient.invalidateQueries({ queryKey: ['itinerary-route', tripId] });
    void loadItinerary(false);
  }, [loadItinerary, queryClient, tripId]);

  useTripEvents(tripId, handleTripEvent, handleSseAccessDenied, handleSseReconnected);

  const hydratedDays: ItineraryDay[] = useMemo(() => {
    const costByItemId = new Map<string, number>();
    (tripExpenses ?? []).forEach((exp) => {
      if (exp.itineraryItemId) {
        costByItemId.set(
          exp.itineraryItemId,
          (costByItemId.get(exp.itineraryItemId) ?? 0) + exp.amount
        );
      }
    });
    return days.map((day) => ({
      ...day,
      items: (day.items || []).map((rawItem) => {
        const linkedCost = costByItemId.get(rawItem.id);
        const item = linkedCost !== undefined ? { ...rawItem, costVND: linkedCost } : rawItem;
        if (item.placeId) {
          const resolved = placesById[item.placeId];
          if (resolved) {
            return {
              ...item,
              placeName: resolved.name,
              address: resolved.address,
              imageUrl: resolved.imageUrl || undefined,
              rating: resolved.rating ?? null,
              priceLevel: resolved.priceLevel ?? null,
              openingHours: resolved.openingHours,
            };
          }
        }
        return item;
      }),
    }));
  }, [days, placesById, tripExpenses]);

  const voteCards: VoteCardViewModel[] = useMemo(() => {
    const cards: VoteCardViewModel[] = [];
    hydratedDays.forEach((day, idx) => {
      const dayNumber = day.dayNumber || idx + 1;
      const dayLabel = day.label || `Ngày ${dayNumber}`;
      (day.items || []).forEach((item) => {
        const history = votesByItemId[item.id] || [];
        if (history.length === 0) return;
        const activeVote =
          history.find((v) => v.resolutionState === 'PENDING') ||
          history.find((v) => v.resolutionState === 'CONFIRMED');
        if (!activeVote) return;
        cards.push({
          vote: activeVote,
          item,
          dayId: day.id,
          dayLabel,
          dayNumber,
          history,
        });
      });
    });

    cards.sort((a, b) => {
      const aPending = a.vote.resolutionState === 'PENDING' ? 0 : 1;
      const bPending = b.vote.resolutionState === 'PENDING' ? 0 : 1;
      if (aPending !== bPending) return aPending - bPending;
      if (a.dayNumber !== b.dayNumber) return a.dayNumber - b.dayNumber;
      const timeCmp = (a.item.startTime || '').localeCompare(b.item.startTime || '');
      if (timeCmp !== 0) return timeCmp;
      return a.item.id.localeCompare(b.item.id);
    });

    return cards;
  }, [hydratedDays, votesByItemId]);

  return {
    days,
    setDays,
    hydratedDays,
    selectedDayId,
    setSelectedDayId,
    modalTargetDayId,
    setModalTargetDayId,
    isItineraryLoading,
    votesByItemId,
    commentsByItemId,
    placesById,
    placesByIdRef,
    isVotesLoading,
    voteCards,
    registerPlace,
    ensurePlacesLoaded,
    refreshItemVotes,
    refreshItemComments,
    loadItinerary,
    loadAllVotes,
    handleDateRangeUpdated,
  };
}
