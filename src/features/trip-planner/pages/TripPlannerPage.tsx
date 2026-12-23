import { lazy, Suspense, useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueries, useQueryClient } from '@tanstack/react-query';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { addDays, endOfDay, parseISO } from 'date-fns';
import { useTripById, useTripMembers, useUpdateTrip, TRIP_KEYS } from '@/features/trip/hooks/useTrips';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { TripMembersModal } from '@/features/trip/components/TripMembersModal';
import { TripBudgetSection } from '../components/TripBudgetSection';
import { itineraryApi } from '../api/itineraryApi';
import { voteApi, extractVoteErrorMessage } from '../api/voteApi';
import { commentApi } from '../api/commentApi';
import { useTripEvents } from '../hooks/useTripEvents';
import { useActivityLogSync } from '@/features/activity-log/hooks/useActivityLogs';
import { placeApi } from '@/features/place/api/placeApi';
import type {
  PlaceSearchResult,
  ResolvedPlaceResponse,
} from '@/features/place/types/place.types';
import type { TripResponse, TripRole } from '@/features/trip/types/trip.types';
import type {
  FoodSuggestionItem,
  InspectedFoodSuggestion,
  ItineraryDay,
  ItineraryItemResponse,
  CreateItineraryItemRequest,
  UpdateItineraryItemRequest,
  RouteLegResponse,
} from '../types/planner.types';
import type {
  CommentResponse,
  DroppedPlaceData,
  TripEventPayload,
  VoteCardViewModel,
  VoteResponse,
} from '../types/vote.types';
import { hasCoordinates } from '@/features/place/utils/placePresentation';
import { PlaceSearch } from '@/features/place/components/PlaceSearch';
import { placeKeys, resolvedPlaceOptions } from '@/features/place/hooks/usePlaceSearch';
import { dayRouteOptions } from '../hooks/useDayRoute';
import { routeMatches } from '../utils/routeStops';
import {
  FINANCE_KEYS,
  getFinanceErrorMessage,
  useCreateExpense,
  useDeleteExpense,
  useTripExpenses,
  useUpdateExpense,
} from '@/features/finance/hooks/useFinance';
import type { CreateExpenseRequest, ExpenseCategory } from '@/features/finance/types/finance.types';
import { AddExpenseModal } from '@/features/finance/components/AddExpenseModal';
import { TripPlannerHeader } from '../components/TripPlannerHeader';
import { TripSidebarNavigation } from '../components/TripSidebarNavigation';
import { RecommendedTemplates } from '@/features/templates/components/RecommendedTemplates';
import { TimelineDaySection } from '../components/TimelineDaySection';
import { CollaborationRightPanel } from '../components/CollaborationRightPanel';
import type { MapStyleId } from '../constants/mapStyles';
import { AddItineraryItemModal } from '../components/AddItineraryItemModal';
import { EditItineraryItemModal } from '../components/EditItineraryItemModal';
import { EditTripDateRangeModal } from '../components/EditTripDateRangeModal';
import { CreatePollModal } from '../components/CreatePollModal';
import { DeleteActivityModal } from '../components/DeleteActivityModal';
import type { SelectedPlaceData } from '../components/PlaceSearchDropdown';
import { getFoodSuggestionKey } from '../utils/placeHelpers';
import {
  ACTIVITY_CATEGORIES,
  getCategoryById,
  resolveActivityCategoryId,
} from '../constants/activityCategories';
import { formatDayDisplay, formatTripDateRangeShort } from '../utils/formatters';
import { toast } from 'sonner';
import {
  Calendar,
  Loader2,
  MapPin,
  Menu,
  MessageSquare,
  Wallet,
} from 'lucide-react';

const ActivityPhotosModal = lazy(() => import('@/features/photos/components/ActivityPhotosModal'));

const isValidHhMm = (val?: string): val is string =>
  Boolean(val && /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(val));

const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const formatMinutes = (totalMinutes: number): string => {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(normalized / 60)).padStart(2, '0')}:${String(normalized % 60).padStart(2, '0')}`;
};

const recalculateReorderedTimes = (
  oldOrdered: ItineraryItemResponse[],
  newOrdered: ItineraryItemResponse[]
): ItineraryItemResponse[] => {
  const oldFixed = oldOrdered.filter(
    (it) => !it.flexible && isValidHhMm(it.startTime) && isValidHhMm(it.endTime)
  );
  const newFixed = newOrdered.filter(
    (it) => !it.flexible && isValidHhMm(it.startTime) && isValidHhMm(it.endTime)
  );
  if (oldFixed.length < 2 || oldFixed.length !== newFixed.length) {
    return newOrdered;
  }

  const origStarts = oldFixed.map((it) => it.startTime!);
  const origEnds = oldFixed.map((it) => it.endTime!);
  const oldStartMins = origStarts.map(toMinutes);
  const oldEndMins = origEnds.map((endStr, i) => {
    const e = toMinutes(endStr);
    return e > oldStartMins[i] ? e : e + 1440;
  });

  const gaps = oldFixed.slice(0, -1).map((_, i) => Math.max(0, oldStartMins[i + 1] - oldEndMins[i]));

  const computedStarts: string[] = [];
  const computedEnds: string[] = [];
  let useFallback = false;
  let cursor = oldStartMins[0];

  for (let i = 0; i < newFixed.length; i++) {
    const s = toMinutes(newFixed[i].startTime!);
    const e = toMinutes(newFixed[i].endTime!);
    const duration = e > s ? e - s : e + 1440 - s;
    if (cursor >= 1440) {
      useFallback = true;
      break;
    }
    const newEnd = cursor + duration;
    computedStarts.push(formatMinutes(cursor));
    computedEnds.push(formatMinutes(newEnd % 1440));
    if (i < gaps.length) {
      cursor = newEnd + gaps[i];
    }
  }

  const timeById = new Map<string, { startTime: string; endTime: string }>();
  newFixed.forEach((it, i) => {
    timeById.set(it.id, {
      startTime: useFallback ? origStarts[i] : computedStarts[i],
      endTime: useFallback ? origEnds[i] : computedEnds[i],
    });
  });

  return newOrdered.map((it) => {
    const nextTimes = timeById.get(it.id);
    return nextTimes ? { ...it, ...nextTimes } : it;
  });
};

function mapItemCategoryToExpense(category?: string): ExpenseCategory {
  const c = (category || '').toLowerCase();
  if (/food|restaurant|cafe|coffee|eat|dining|ăn/.test(c)) return 'FOOD';
  if (/hotel|lodg|stay|accommodation|resort|homestay/.test(c)) return 'HOTEL';
  if (/transport|car|taxi|bus|train|flight|grab/.test(c)) return 'TRANSPORT';
  if (/ticket|attraction|tour|museum/.test(c)) return 'TICKETS';
  if (/shop|market|mall/.test(c)) return 'SHOPPING';
  return 'OTHER';
}

function toResolvedPlaceFromSuggestion(
  suggestion: FoodSuggestionItem,
  fallbackId: string
): ResolvedPlaceResponse {
  return {
    id: suggestion.placeId || fallbackId,
    externalPlaceId: suggestion.externalPlaceId || suggestion.placeId || fallbackId,
    provider:
      suggestion.provider === 'VIGO_CURATED' || suggestion.provider === 'GOONG'
        ? suggestion.provider
        : undefined,
    name: suggestion.name,
    address: suggestion.address || undefined,
    latitude: suggestion.latitude ?? null,
    longitude: suggestion.longitude ?? null,
    categories: suggestion.categories || ['FOOD'],
    priceLevel: suggestion.priceLevel ?? null,
    rating: suggestion.rating ?? null,
    imageUrl: suggestion.imageUrl ?? null,
    description: suggestion.description ?? null,
    mealSlots: suggestion.mealSlots,
    specialties: suggestion.specialties,
    isCuratedLocal: suggestion.isCuratedLocal,
  };
}

export default function TripPlannerPage() {
  const { tripId = '' } = useParams<{ tripId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: trip, isLoading: isTripLoading } = useTripById(tripId);
  const { data: members = [] } = useTripMembers(tripId);
  const currentUser = useAuthStore((state) => state.user);
  const syncActivityLogs = useActivityLogSync(tripId);
  const { data: tripExpenses } = useTripExpenses(tripId);
  const createExpenseMutation = useCreateExpense(tripId);
  const updateExpenseMutation = useUpdateExpense(tripId);
  const deleteExpenseMutation = useDeleteExpense(tripId);

  // Clear legacy Geoapify area cache if present
  useEffect(() => {
    if (!tripId) return;
    try {
      localStorage.removeItem(`vigo_trip_area_${tripId}`);
    } catch {
      // ignore storage errors
    }
  }, [tripId]);

  // States
  const [days, setDays] = useState<ItineraryDay[]>([]);
  const [selectedDayId, setSelectedDayId] = useState<string>('');
  const [modalTargetDayId, setModalTargetDayId] = useState<string>('');
  const { data: destinations = [] } = useQuery({
    queryKey: placeKeys.destinations(trip?.destination?.trim() || ''),
    queryFn: ({ signal }) => placeApi.getDestinations(trip!.destination.trim(), signal),
    enabled: !!trip?.destination?.trim(), staleTime: 300_000, retry: false,
  });
  const center = hasCoordinates(trip) ? trip : destinations.find(hasCoordinates);
  const effectiveLat = center?.latitude ?? undefined;
  const effectiveLon = center?.longitude ?? undefined;
  const [previewPlace, setPreviewPlace] = useState<ResolvedPlaceResponse | null>(null);
  const [inspectedFoodSuggestion, setInspectedFoodSuggestion] =
    useState<InspectedFoodSuggestion | null>(null);
  const [inspectedSearchPlace, setInspectedSearchPlace] = useState<{
    item: ItineraryItemResponse;
    place: ResolvedPlaceResponse;
  } | null>(null);
  const [isProposingSearchPlace, setIsProposingSearchPlace] = useState(false);
  const [attachingSuggestionKey, setAttachingSuggestionKey] = useState<string | null>(null);
  const [isExploreOpen, setIsExploreOpen] = useState(false);

  const [nowTs] = useState(() => Date.now());

  const isTripEditLocked = useMemo(() => {
    const refDate = trip?.endDate || trip?.startDate;
    if (!refDate) return false;
    try {
      const lockDeadline = endOfDay(addDays(parseISO(refDate), 3));
      return nowTs > lockDeadline.getTime();
    } catch {
      return false;
    }
  }, [trip?.endDate, trip?.startDate, nowTs]);

  const currentUserRole: TripRole | undefined = useMemo(() => {
    const found = members.find((m) => m.userId === currentUser?.id);
    if (isTripEditLocked && found?.role) {
      return 'VIEWER';
    }
    return found?.role;
  }, [members, currentUser?.id, isTripEditLocked]);

  const [votesByItemId, setVotesByItemId] = useState<Record<string, VoteResponse[]>>({});
  const [commentsByItemId, setCommentsByItemId] = useState<
    Record<string, CommentResponse[]>
  >({});
  const [placesById, setPlacesById] = useState<Record<string, ResolvedPlaceResponse>>({});
  const placesByIdRef = useRef<Record<string, ResolvedPlaceResponse>>({});
  const [isVotesLoading, setIsVotesLoading] = useState(false);
  const [busyVoteId, setBusyVoteId] = useState<string | null>(null);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [viewMode, setViewMode] = useState<'photo' | 'list'>('list');
  const [isItineraryLoading, setIsItineraryLoading] = useState(true);
  const [collapsedDays, setCollapsedDays] = useState<Record<string, boolean>>({});
  const [routeVehicle, setRouteVehicle] = useState<'car' | 'bike'>('car');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<'itinerary' | 'poll' | 'map' | 'budget'>('itinerary');
  const [rightPanelTab, setRightPanelTab] = useState<'poll' | 'map'>('map');
  const [mapStyle, setMapStyle] = useState<MapStyleId>('google-standard');
  const [focusedCommentItemId, setFocusedCommentItemId] = useState<string | null>(null);
  const [photoTarget, setPhotoTarget] = useState<{ tripId: string; itemId: string } | null>(null);
  const [editingCostItem, setEditingCostItem] = useState<ItineraryItemResponse | null>(null);
  const [editingItemTarget, setEditingItemTarget] = useState<{
    item: ItineraryItemResponse;
    dayId: string;
    dayLabel: string;
    isLastDay: boolean;
  } | null>(null);
  const [deletingItem, setDeletingItem] = useState<ItineraryItemResponse | null>(null);
  const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);
  const [isDateRangeModalOpen, setIsDateRangeModalOpen] = useState(false);
  const [customTripName, setCustomTripName] = useState<string | null>(null);
  const { mutateAsync: updateTripAsync } = useUpdateTrip();

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isPollModalOpen, setIsPollModalOpen] = useState(false);
  const [pollInitialItemId, setPollInitialItemId] = useState<string | undefined>(undefined);
  const [pollInitialPlace, setPollInitialPlace] = useState<PlaceSearchResult | null>(null);
  const [isTabletSidebarOpen, setIsTabletSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isTabletSidebarOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsTabletSidebarOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isTabletSidebarOpen]);

  useEffect(() => {
    placesByIdRef.current = placesById;
  }, [placesById]);

  const ensurePlacesLoaded = useCallback(async (placeIds: string[]) => {
    const uniqueMissing = Array.from(new Set(placeIds)).filter(
      (id) => Boolean(id) && !placesByIdRef.current[id]
    );
    if (uniqueMissing.length === 0) return;

    const settled = await Promise.allSettled(
      uniqueMissing.map((id) => queryClient.fetchQuery({ queryKey: placeKeys.detail(id), queryFn: ({ signal }) => placeApi.getPlaceById(id, signal), staleTime: 300_000, retry: false }))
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
  }, [queryClient]);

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
            items: (d.items || []).map((it) => {
              let category = it.category;
              if (!category && it.note) {
                const match = it.note.match(/Danh mục:\s*([^\n\r•]+)/i);
                if (match) {
                  const raw = match[1].trim();
                  const found = ACTIVITY_CATEGORIES.find(
                    (c) =>
                      c.id.toLowerCase() === raw.toLowerCase() ||
                      c.name.toLowerCase() === raw.toLowerCase()
                  );
                  category = found ? found.id : raw;
                }
              }
              return {
                ...it,
                category,
              };
            }),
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
        const currentMember = members.find((m) => m.userId === currentUser?.id);
        if (
          currentUser &&
          (event.entityId === currentUser.id ||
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
            setSelectedItemId((prev) =>
              prev && removedIds.includes(prev) ? null : prev
            );
          }
        }
      }
    },
    [
      queryClient,
      tripId,
      members,
      currentUser,
      navigate,
      refreshItemVotes,
      refreshItemComments,
      loadItinerary,
      handleDateRangeUpdated,
      syncActivityLogs,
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

  const editingLinkedExpense = useMemo(() => {
    if (!editingCostItem) return null;
    return (tripExpenses ?? []).find((e) => e.itineraryItemId === editingCostItem.id) ?? null;
  }, [editingCostItem, tripExpenses]);

  const editingCostDefaults = useMemo(() => {
    if (!editingCostItem) return undefined;
    const ownerDay = days.find((d) => (d.items || []).some((it) => it.id === editingCostItem.id));
    return {
      description: editingCostItem.placeName || editingCostItem.title || 'Chi phí hoạt động',
      category: mapItemCategoryToExpense(editingCostItem.category),
      itineraryItemId: editingCostItem.id,
      expenseDate: ownerDay?.date,
    };
  }, [editingCostItem, days]);

  const canDeleteEditingLinkedExpense =
    !!editingLinkedExpense &&
    currentUserRole !== 'VIEWER' &&
    (currentUserRole === 'ORGANIZER' ||
      editingLinkedExpense.createdBy === currentUser?.id ||
      editingLinkedExpense.payerId === currentUser?.id);

  const handleSaveActivityCost = async (payload: CreateExpenseRequest) => {
    if (currentUserRole === 'VIEWER') {
      toast.warning('Bạn chỉ có quyền xem, không thể chỉnh sửa chi phí');
      return;
    }
    try {
      if (editingLinkedExpense) {
        await updateExpenseMutation.mutateAsync({
          expenseId: editingLinkedExpense.id,
          data: payload,
        });
        toast.success('Đã cập nhật chi phí thành công');
      } else {
        await createExpenseMutation.mutateAsync(payload);
        toast.success('Đã thêm chi phí thành công!');
      }
      setEditingCostItem(null);
    } catch (err) {
      toast.error(getFinanceErrorMessage(err, 'Không thể lưu chi phí'));
    }
  };

  const handleDeleteActivityCost = async () => {
    if (!editingCostItem || currentUserRole === 'VIEWER') return;
    const linked = (tripExpenses ?? []).filter((e) => e.itineraryItemId === editingCostItem.id);
    if (linked.length === 0) return;
    try {
      await Promise.all(linked.map((e) => deleteExpenseMutation.mutateAsync(e.id)));
      toast.info('Đã xóa chi phí');
      setEditingCostItem(null);
    } catch (err) {
      toast.error(getFinanceErrorMessage(err, 'Không thể xóa chi phí'));
    }
  };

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

  const currentDay = hydratedDays.find((d) => d.id === selectedDayId) || hydratedDays[0];
  const photoDay = photoTarget?.tripId === tripId ? hydratedDays.find((day) => day.items.some((item) => item.id === photoTarget.itemId)) : undefined;
  const photoActivity = photoDay?.items.find((item) => item.id === photoTarget?.itemId);
  const activeTargetDay =
    hydratedDays.find((d) => d.id === (modalTargetDayId || selectedDayId)) || currentDay;

  const routeQueries = useQueries({ queries: hydratedDays.map((day) => dayRouteOptions(tripId, day, routeVehicle, placesById, day.id === currentDay?.id)) });
  const currentRouteQuery = routeQueries[hydratedDays.findIndex((day) => day.id === currentDay?.id)];
  const currentDayRoute = currentRouteQuery?.data;
  const isRouteLoading = currentRouteQuery?.isFetching || false;
  const isRouteError = currentRouteQuery?.isError || false;
  const routeLegsByDayId: Record<string, Record<string, RouteLegResponse>> = Object.fromEntries(hydratedDays.map((day, index) => {
    const route = routeQueries[index]?.data;
    return [day.id, Object.fromEntries((routeMatches(route, day, routeVehicle, placesById) ? route!.legs : []).map((leg) => [leg.fromItemId, leg]))];
  }));
  const handlePreviewPlace = (place: ResolvedPlaceResponse) => {
    setInspectedFoodSuggestion(null);
    setInspectedSearchPlace(null);
    setPreviewPlace(place); setIsExploreOpen(false); setRightPanelTab('map');
    if (window.innerWidth < 1024) setMobileTab('map');
  };

  const handleSelectItemFromTimeline = useCallback((itemId: string, dayId: string) => {
    setInspectedFoodSuggestion(null);
    setInspectedSearchPlace(null);
    setPreviewPlace(null);
    setSelectedItemId(itemId);
    setSelectedDayId(dayId);
    setRightPanelTab('map');
    if (window.innerWidth < 1024) {
      setMobileTab('map');
    }
  }, []);

  const handleSelectItemFromMap = useCallback((itemId: string, dayId: string) => {
    setInspectedFoodSuggestion(null);
    setInspectedSearchPlace(null);
    setPreviewPlace(null);
    setSelectedItemId(itemId);
    setSelectedDayId(dayId);
    setCollapsedDays((prev) => ({ ...prev, [dayId]: false }));
    if (window.innerWidth < 1024) {
      setMobileTab('itinerary');
    }
    requestAnimationFrame(() => {
      const el = document.getElementById(`timeline-item-${itemId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, []);

  const handleOpenItemComments = useCallback((itemId: string) => {
    setFocusedCommentItemId(itemId);
    setRightPanelTab('poll');
    if (window.innerWidth < 1024) {
      setMobileTab('poll');
    }
    requestAnimationFrame(() => {
      const target =
        document.getElementById(`vote-card-item-${itemId}`) ||
        document.getElementById('focused-item-comments');
      target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleMoveItemToDay = useCallback(
    async (item: ItineraryItemResponse, targetDayId: string, targetOrder?: number) => {
      if (!tripId) return;
      try {
        await itineraryApi.moveItemToDay(tripId, item.id, {
          targetDayId,
          targetOrder,
          expectedVersion: item.version ?? 1,
        });
        await loadItinerary(false);
        toast.success('Đã chuyển hoạt động sang ngày mới!');
      } catch (err) {
        const parsed = extractVoteErrorMessage(
          err,
          'Không thể chuyển hoạt động sang ngày này (có thể bị trùng giờ).'
        );
        toast.error(parsed.message);
        await loadItinerary(false);
      }
    },
    [tripId, loadItinerary]
  );

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || !tripId || active.id === over.id) return;

      const activeData = active.data.current as
        | { type?: string; dayId?: string; item?: ItineraryItemResponse }
        | undefined;
      const overData = over.data.current as
        | { type?: string; dayId?: string; item?: ItineraryItemResponse }
        | undefined;

      const sourceDayId = activeData?.dayId;
      const draggedItem = activeData?.item;
      if (!sourceDayId || !draggedItem) return;

      const targetDayId =
        overData?.dayId ||
        (typeof over.id === 'string' && over.id.startsWith('day-drop-')
          ? over.id.replace('day-drop-', '')
          : undefined);
      if (!targetDayId) return;

      if (sourceDayId === targetDayId) {
        const sourceDay = days.find((d) => d.id === sourceDayId);
        if (!sourceDay) return;
        const currentSorted = [...(sourceDay.items || [])].sort(
          (a, b) => (a.order ?? 0) - (b.order ?? 0)
        );
        const oldIndex = currentSorted.findIndex((i) => i.id === String(active.id));
        const newIndex = currentSorted.findIndex((i) => i.id === String(over.id));
        if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return;

        const reorderedRaw = arrayMove(currentSorted, oldIndex, newIndex).map((it, idx) => ({
          ...it,
          order: idx + 1,
        }));
        const reordered = recalculateReorderedTimes(currentSorted, reorderedRaw);

        setDays((prev) =>
          prev.map((d) => (d.id === sourceDayId ? { ...d, items: reordered } : d))
        );

        try {
          await itineraryApi.reorderDayItems(
            tripId,
            sourceDayId,
            reordered.map((it) => it.id)
          );
          await loadItinerary(false);
          toast.success('Đã cập nhật thứ tự và điều chỉnh lại khung giờ');
        } catch (err) {
          const parsed = extractVoteErrorMessage(err, 'Không thể sắp xếp lại thứ tự hoạt động.');
          toast.error(parsed.message);
          await loadItinerary(false);
        }
        return;
      }

      // Cross-day move
      const targetDay = days.find((d) => d.id === targetDayId);
      const targetSorted = [...(targetDay?.items || [])].sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0)
      );
      const overIndex = targetSorted.findIndex((i) => i.id === String(over.id));
      const targetOrder = overIndex >= 0 ? overIndex + 1 : targetSorted.length + 1;

      await handleMoveItemToDay(draggedItem, targetDayId, targetOrder);
    },
    [tripId, days, loadItinerary, handleMoveItemToDay]
  );

  const availableDaysForMove = useMemo(
    () =>
      hydratedDays.map((d, idx) => ({
        id: d.id,
        label: d.label || formatDayDisplay(d.date, d.dayNumber || idx + 1),
      })),
    [hydratedDays]
  );

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [activeSection, setActiveSection] = useState<'overview' | 'itinerary' | 'budget'>('overview');
  const isTickingRef = useRef(false);

  // Synchronize active major section and selected day as user scrolls the center workspace
  const handleScroll = () => {
    if (isTickingRef.current) return;
    isTickingRef.current = true;

    requestAnimationFrame(() => {
      isTickingRef.current = false;
      const container = scrollContainerRef.current;
      if (!container) return;

      const scrollTop = container.scrollTop;
      const scrollHeight = container.scrollHeight;
      const clientHeight = container.clientHeight;

      // Check if user scrolled to bottom
      if (scrollTop + clientHeight >= scrollHeight - 60) {
        setActiveSection('budget');
        return;
      }

      const containerRect = container.getBoundingClientRect();
      const containerTop = containerRect.top;
      const offsetThreshold = 140;

      const budgetEl = document.getElementById('budget-section');
      const itineraryEl = document.getElementById('itinerary-section');

      const budgetTop = budgetEl ? budgetEl.getBoundingClientRect().top - containerTop : Infinity;
      const itineraryTop = itineraryEl ? itineraryEl.getBoundingClientRect().top - containerTop : Infinity;

      if (budgetTop <= offsetThreshold) {
        setActiveSection('budget');
      } else if (itineraryTop <= offsetThreshold) {
        setActiveSection('itinerary');

        // Check which day is currently active in viewport
        const dayElements = container.querySelectorAll('.day-container');
        let currentDayId: string | null = null;
        dayElements.forEach((el) => {
          const top = el.getBoundingClientRect().top - containerTop;
          if (top <= 200) {
            const dayId = el.getAttribute('data-day-id');
            if (dayId) currentDayId = dayId;
          }
        });
        if (currentDayId && currentDayId !== selectedDayId) {
          setSelectedDayId(currentDayId);
        }
      } else {
        setActiveSection('overview');
      }
    });
  };

  // Handlers for Add Item (calls backend POST /itinerary/days/{dayId}/items)
  const handleAddItem = async (
    data: CreateItineraryItemRequest,
    dayId?: string,
    category?: string
  ) => {
    if (currentUserRole === 'VIEWER') {
      toast.error('Bạn chỉ có quyền xem chuyến đi này.');
      return;
    }
    const targetDayId = dayId || modalTargetDayId || selectedDayId || days[0]?.id;
    if (!targetDayId) {
      toast.error('Vui lòng chọn ngày trước khi thêm hoạt động');
      return;
    }

    try {
      const newItem = await itineraryApi.createItem(tripId, targetDayId, data);
      setDays((prevDays) =>
        prevDays.map((d) => {
          if (d.id === targetDayId) {
            const updatedItems = [
              ...(d.items || []),
              {
                ...newItem,
                category: category || newItem.category,
              },
            ];
            return { ...d, items: updatedItems };
          }
          return d;
        })
      );
      setIsAddModalOpen(false);
      toast.success('Đã thêm hoạt động vào lịch trình!', {
        description: `${data.title} (${data.startTime} - ${data.endTime})`,
      });
    } catch (err) {
      toast.error('Không thể thêm hoạt động. Vui lòng kiểm tra lại khung giờ.');
      console.error(err);
    }
  };

  // Update Item (calls backend PATCH /itinerary/items/{itemId})
  const handleUpdateItem = async (
    itemId: string,
    data: UpdateItineraryItemRequest,
    category?: string
  ) => {
    if (!tripId || !itemId) return;
    if (currentUserRole === 'VIEWER') {
      toast.error('Bạn chỉ có quyền xem chuyến đi này.');
      throw new Error('Bạn chỉ có quyền xem chuyến đi này.');
    }
    try {
      const updated = await itineraryApi.updateItem(tripId, itemId, data);
      setDays((prevDays) =>
        prevDays.map((d) => {
          const hasItem = (d.items || []).some((it) => it.id === itemId);
          if (!hasItem) return d;
          const updatedItems = (d.items || [])
            .map((it) =>
              it.id === itemId
                ? {
                  ...it,
                  ...updated,
                  category: category ?? updated.category ?? undefined,
                }
                : it
            )
            .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
          return { ...d, items: updatedItems };
        })
      );
      setEditingItemTarget(null);
      toast.success('Đã cập nhật hoạt động!');
    } catch (err) {
      const parsed = extractVoteErrorMessage(
        err,
        'Không thể cập nhật hoạt động. Vui lòng kiểm tra lại khung giờ.'
      );
      toast.error(parsed.message);
      if (parsed.status === 409 && parsed.code === 'VERSION_CONFLICT') {
        const refreshedDays = await loadItinerary(false);
        const latestItem = refreshedDays
          .flatMap((d) => d.items || [])
          .find((it) => it.id === itemId);
        if (latestItem) {
          setEditingItemTarget((prev) =>
            prev ? { ...prev, item: latestItem } : null
          );
        } else {
          setEditingItemTarget(null);
        }
      }
      throw new Error(parsed.message, { cause: err });
    }
  };

  // Propose a place into the real Backend Vote workflow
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
        queryClient.setQueryData(placeKeys.detail(resolved.id), resolved);
        setPlacesById((prev) => {
          const next = { ...prev, [resolved.id]: resolved };
          placesByIdRef.current = next;
          return next;
        });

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
            const content = `[${resolved.name}] ${trimmedComment}`.slice(
              0,
              2000
            );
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
      queryClient,
      currentUserRole,
      refreshItemVotes,
      refreshItemComments,
      loadItinerary,
    ]
  );

  // Attach Place from Timeline slot search -> Open CreatePollModal pre-filled so user can add a comment
  const handleAttachPlaceToItem = (itemId: string, place: SelectedPlaceData) => {
    if (currentUserRole !== 'ORGANIZER' && currentUserRole !== 'MEMBER') {
      toast.error('Bạn chỉ có quyền xem chuyến đi này.');
      return;
    }
    if (!place.externalPlaceId) {
      toast.error('Vui lòng chọn địa điểm hợp lệ từ danh sách tìm kiếm.');
      return;
    }

    const placeObj: PlaceSearchResult = {
      externalPlaceId: place.externalPlaceId,
      name: place.title,
      address: place.address || '',
      latitude: place.latitude,
      longitude: place.longitude,
      categoryLabel: place.category,
    };

    setPollInitialItemId(itemId);
    setPollInitialPlace(placeObj);
    setIsPollModalOpen(true);
  };

  const handleQuickAddFoodSuggestion = useCallback(
    async (item: ItineraryItemResponse, suggestion: FoodSuggestionItem) => {
      if (!tripId || !item.id) return;
      if (currentUserRole === 'VIEWER') {
        toast.error('Bạn chỉ có quyền xem chuyến đi này.');
        return;
      }

      const cardKey = getFoodSuggestionKey(item.id, suggestion);
      setAttachingSuggestionKey(cardKey);
      try {
        let resolvedPlaceId = suggestion.placeId || undefined;
        let resolvedPlace: ResolvedPlaceResponse | null = null;

        if (resolvedPlaceId) {
          resolvedPlace = toResolvedPlaceFromSuggestion(suggestion, resolvedPlaceId);
        } else if (
          suggestion.externalPlaceId &&
          suggestion.provider !== 'VIGO_CURATED'
        ) {
          resolvedPlace = await queryClient.fetchQuery(
            resolvedPlaceOptions(suggestion.externalPlaceId)
          );
          resolvedPlaceId = resolvedPlace?.id;
        } else {
          toast.error('Địa điểm gợi ý chưa có mã định danh hợp lệ.');
          return;
        }

        if (!resolvedPlaceId || !resolvedPlace) {
          toast.error('Địa điểm gợi ý chưa có mã định danh hợp lệ.');
          return;
        }

        const placeKeyId = resolvedPlaceId;
        const cachedPlace = resolvedPlace;
        queryClient.setQueryData(placeKeys.detail(placeKeyId), cachedPlace);
        setPlacesById((prev) => {
          const next = { ...prev, [placeKeyId]: cachedPlace };
          placesByIdRef.current = next;
          return next;
        });

        const updated = await itineraryApi.updateItem(tripId, item.id, {
          expectedVersion: item.version ?? 1,
          placeId: resolvedPlaceId,
          category: 'FOOD',
        });

        setDays((prevDays) =>
          prevDays.map((d) => ({
            ...d,
            items: (d.items || []).map((it) =>
              it.id === item.id
                ? {
                    ...it,
                    ...updated,
                    placeId: updated.placeId || resolvedPlaceId,
                    category: updated.category || 'FOOD',
                  }
                : it
            ),
          }))
        );

        setSelectedItemId(item.id);
        setInspectedFoodSuggestion(null);
        setPreviewPlace(null);
        void queryClient.invalidateQueries({ queryKey: ['itinerary-route', tripId] });
        void queryClient.invalidateQueries({ queryKey: ['food-suggestions', tripId] });
        toast.success(`Đã gắn "${suggestion.name}" vào "${item.title}"!`);
      } catch (err) {
        const parsed = extractVoteErrorMessage(
          err,
          'Không thể gắn quán ăn gợi ý vào lịch trình.'
        );
        toast.error(parsed.message);
        if (parsed.status === 409) {
          await loadItinerary(false);
        }
      } finally {
        setAttachingSuggestionKey(null);
      }
    },
    [tripId, currentUserRole, queryClient, loadItinerary]
  );

  const handleInspectFoodSuggestion = useCallback((payload: InspectedFoodSuggestion) => {
    setSelectedItemId(null);
    setInspectedSearchPlace(null);
    setInspectedFoodSuggestion(payload);
    setPreviewPlace(
      toResolvedPlaceFromSuggestion(
        payload.suggestion,
        payload.suggestion.placeId || payload.suggestion.externalPlaceId || 'preview-food'
      )
    );
    setRightPanelTab('map');
    if (window.innerWidth < 1024) {
      setMobileTab('map');
    }
  }, []);

  const handleInspectSearchPlace = useCallback(
    (item: ItineraryItemResponse, selectedPlace: SelectedPlaceData) => {
      const immediatePlace: ResolvedPlaceResponse = {
        id: selectedPlace.externalPlaceId || `preview-${Date.now()}`,
        externalPlaceId: selectedPlace.externalPlaceId || '',
        name: selectedPlace.title,
        address: selectedPlace.address,
        latitude: selectedPlace.latitude ?? null,
        longitude: selectedPlace.longitude ?? null,
        categories: selectedPlace.category ? [selectedPlace.category] : [],
        imageUrl: selectedPlace.imageUrl ?? null,
      };
      setSelectedItemId(null);
      setInspectedFoodSuggestion(null);
      setInspectedSearchPlace({ item, place: immediatePlace });
      setPreviewPlace(immediatePlace);
      setRightPanelTab('map');
      if (window.innerWidth < 1024) {
        setMobileTab('map');
      }
      if (selectedPlace.externalPlaceId) {
        void queryClient
          .fetchQuery(resolvedPlaceOptions(selectedPlace.externalPlaceId))
          .then((resolved) => {
            setInspectedSearchPlace((prev) =>
              prev && prev.place.externalPlaceId === resolved.externalPlaceId
                ? { item: prev.item, place: resolved }
                : prev
            );
            setPreviewPlace((prev) =>
              prev && prev.externalPlaceId === resolved.externalPlaceId
                ? resolved
                : prev
            );
          })
          .catch(() => {
            // Keep immediate preview info if details lookup fails
          });
      }
    },
    [queryClient]
  );

  const handleProposeInspectedSearchPlace = useCallback(
    async (item: ItineraryItemResponse, place: ResolvedPlaceResponse) => {
      setIsProposingSearchPlace(true);
      try {
        await handleProposePlaceToVote(item.id, {
          placeId: place.id && place.id !== place.externalPlaceId ? place.id : undefined,
          externalPlaceId: place.externalPlaceId || undefined,
          name: place.name,
        });
        setInspectedSearchPlace(null);
        setPreviewPlace(null);
        setRightPanelTab('poll');
        if (window.innerWidth < 1024) {
          setMobileTab('poll');
        }
      } finally {
        setIsProposingSearchPlace(false);
      }
    },
    [handleProposePlaceToVote]
  );

  const handleProposeFoodSuggestionToVote = useCallback(
    async (item: ItineraryItemResponse, suggestion: FoodSuggestionItem) => {
      if (suggestion.placeId) {
        const resolved = toResolvedPlaceFromSuggestion(suggestion, suggestion.placeId);
        queryClient.setQueryData(placeKeys.detail(suggestion.placeId), resolved);
        setPlacesById((prev) => {
          const next = { ...prev, [suggestion.placeId!]: resolved };
          placesByIdRef.current = next;
          return next;
        });
      }

      await handleProposePlaceToVote(item.id, {
        placeId: suggestion.placeId || undefined,
        externalPlaceId: suggestion.externalPlaceId || undefined,
        name: suggestion.name,
      });

      setInspectedFoodSuggestion(null);
      setPreviewPlace(null);
      setRightPanelTab('poll');
      if (window.innerWidth < 1024) {
        setMobileTab('poll');
      }
    },
    [queryClient, handleProposePlaceToVote]
  );

  // Remove attached place from an activity (persisted to BE if placeId exists, so user can vote a new place)
  const handleRemovePlaceFromItem = async (itemId: string) => {
    const targetItem = days
      .flatMap((d) => d.items || [])
      .find((it) => it.id === itemId);

    if (targetItem?.placeId && tripId) {
      try {
        const updated = await itineraryApi.removeItemPlace(
          tripId,
          itemId,
          targetItem.version
        );
        setDays((prevDays) =>
          prevDays.map((d) => ({
            ...d,
            items: (d.items || []).map((it) =>
              it.id === itemId
                ? {
                  ...it,
                  placeId: undefined,
                  placeName: undefined,
                  address: undefined,
                  imageUrl: undefined,
                  costVND: undefined,
                  distanceText: undefined,
                  version: updated.version,
                }
                : it
            ),
          }))
        );
        toast.info('Đã xóa địa điểm khỏi hoạt động. Bạn có thể tìm và mở vote địa điểm mới.');
      } catch (err) {
        const parsed = extractVoteErrorMessage(
          err,
          'Không thể xóa địa điểm khỏi hoạt động.'
        );
        toast.error(parsed.message);
        if (parsed.status === 409) {
          await loadItinerary(false);
        }
      }
      return;
    }

    setDays((prevDays) =>
      prevDays.map((d) => ({
        ...d,
        items: (d.items || []).map((it) => {
          if (it.id === itemId) {
            let category = it.category;
            const isKnownId = ACTIVITY_CATEGORIES.some((c) => c.id === category);
            if (!isKnownId && it.note) {
              const match = it.note.match(/Danh mục:\s*([^\n\r•]+)/i);
              if (match) {
                const raw = match[1].trim();
                const found = ACTIVITY_CATEGORIES.find(
                  (c) =>
                    c.id.toLowerCase() === raw.toLowerCase() ||
                    c.name.toLowerCase() === raw.toLowerCase()
                );
                if (found) category = found.id;
              }
            }
            return {
              ...it,
              placeName: undefined,
              address: undefined,
              imageUrl: undefined,
              placeId: undefined,
              costVND: undefined,
              distanceText: undefined,
              category,
            };
          }
          return it;
        }),
      }))
    );
    toast.info('Đã xóa địa điểm khỏi hoạt động');
  };

  // Handle dropping a place into Smart Dropzone to open vote
  const handleDropPlaceToVoting = (data: DroppedPlaceData) => {
    if (currentUserRole === 'VIEWER') {
      toast.error('Bạn chỉ có quyền xem chuyến đi này.');
      return;
    }
    const placeObj: PlaceSearchResult = {
      externalPlaceId: data.externalPlaceId || data.id || '',
      name: data.title || data.name || 'Địa điểm đề xuất',
      address: data.address || '',
      latitude: data.latitude,
      longitude: data.longitude,
      categoryLabel: data.category,
    };

    if (!placeObj.externalPlaceId) {
      toast.error('Địa điểm kéo thả chưa có mã định danh hợp lệ.');
      return;
    }

    setPollInitialItemId(data.itemId);
    setPollInitialPlace(placeObj);
    setIsPollModalOpen(true);
  };

  // Delete Item (opens confirmation modal with API preview & delete)
  const handleDeleteItem = (itemId: string) => {
    const item = days.flatMap((d) => d.items || []).find((it) => it.id === itemId);
    if (item) {
      setDeletingItem(item);
    } else {
      setDeletingItem({
        id: itemId,
        title: 'Hoạt động',
        order: 0,
      });
    }
  };

  // Vote Lifecycle Handlers
  const handleCastBallot = async (vote: VoteResponse, optionId: string) => {
    setBusyVoteId(vote.id);
    try {
      await voteApi.castBallot(tripId, vote.id, {
        optionId,
        expectedVersion: vote.version,
      });
      await refreshItemVotes(vote.itemId);
      toast.success('Đã ghi nhận phiếu bầu của bạn!');
    } catch (err) {
      const parsed = extractVoteErrorMessage(err, 'Không thể bỏ phiếu.');
      toast.error(parsed.message);
      if (parsed.status === 409) {
        await refreshItemVotes(vote.itemId);
      }
    } finally {
      setBusyVoteId(null);
    }
  };

  const handleWithdrawBallot = async (vote: VoteResponse) => {
    setBusyVoteId(vote.id);
    try {
      await voteApi.withdrawBallot(tripId, vote.id, vote.version);
      await refreshItemVotes(vote.itemId);
      toast.info('Đã rút phiếu bầu');
    } catch (err) {
      const parsed = extractVoteErrorMessage(err, 'Không thể rút phiếu.');
      toast.error(parsed.message);
      if (parsed.status === 409) {
        await refreshItemVotes(vote.itemId);
      }
    } finally {
      setBusyVoteId(null);
    }
  };

  const handleCloseVote = async (vote: VoteResponse) => {
    setBusyVoteId(vote.id);
    try {
      const updated = await voteApi.closeVote(tripId, vote.id, {
        expectedVersion: vote.version,
      });
      await refreshItemVotes(vote.itemId);
      if (updated.resolutionState === 'SUPERSEDED' && updated.nextVoteId) {
        toast.info('Kết quả hòa! Hệ thống đã tự động mở vòng bình chọn phụ.');
      } else {
        toast.success('Đã đóng cuộc bình chọn');
      }
    } catch (err) {
      const parsed = extractVoteErrorMessage(err, 'Không thể đóng cuộc bình chọn.');
      toast.error(parsed.message);
      if (parsed.status === 409) {
        await refreshItemVotes(vote.itemId);
      }
    } finally {
      setBusyVoteId(null);
    }
  };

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

  const handleReopenVote = async (vote: VoteResponse, expiresAtIso: string) => {
    setBusyVoteId(vote.id);
    try {
      await voteApi.reopenVote(tripId, vote.id, {
        expectedVersion: vote.version,
        expiresAt: expiresAtIso,
      });
      await refreshItemVotes(vote.itemId);
      toast.success('Đã mở lại cuộc bình chọn!');
    } catch (err) {
      const parsed = extractVoteErrorMessage(err, 'Không thể mở lại bình chọn.');
      toast.error(parsed.message);
      if (parsed.status === 409) {
        await refreshItemVotes(vote.itemId);
      }
    } finally {
      setBusyVoteId(null);
    }
  };

  const handleCancelVote = async (vote: VoteResponse) => {
    setBusyVoteId(vote.id);
    try {
      await voteApi.cancelVote(tripId, vote.id, {
        expectedVersion: vote.version,
      });
      await refreshItemVotes(vote.itemId);
      toast.info('Đã hủy cuộc bình chọn');
    } catch (err) {
      const parsed = extractVoteErrorMessage(err, 'Không thể hủy bình chọn.');
      toast.error(parsed.message);
      if (parsed.status === 409) {
        await refreshItemVotes(vote.itemId);
      }
    } finally {
      setBusyVoteId(null);
    }
  };

  const handleUpdateDeadline = async (vote: VoteResponse, expiresAtIso: string) => {
    setBusyVoteId(vote.id);
    try {
      await voteApi.updateDeadline(tripId, vote.id, {
        expectedVersion: vote.version,
        expiresAt: expiresAtIso,
      });
      await refreshItemVotes(vote.itemId);
      toast.success('Đã cập nhật hạn chót bình chọn');
    } catch (err) {
      const parsed = extractVoteErrorMessage(err, 'Không thể cập nhật hạn chót.');
      toast.error(parsed.message);
      if (parsed.status === 409) {
        await refreshItemVotes(vote.itemId);
      }
    } finally {
      setBusyVoteId(null);
    }
  };

  // Comment Handlers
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
      const parsed = extractVoteErrorMessage(
        err,
        'Không thể cập nhật bình luận.'
      );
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

  if (isTripLoading || isItineraryLoading) {
    return (
      <div className="h-screen w-full grid place-items-center bg-surface">
        <div className="flex flex-col items-center gap-3 text-ink-secondary text-sm">
          <Loader2 className="h-8 w-8 text-primary animate-spin" />
          <p className="font-semibold">Đang tải lịch trình từ máy chủ ViGo...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-screen flex flex-col lg:flex-row bg-surface text-ink-primary antialiased overflow-hidden pb-14 lg:pb-0 selection:bg-primary-soft selection:text-ink-primary">
      {/* Left Column: Header + (Sidebar + Center Canvas) */}
      <div
        className={`flex flex-col lg:flex-none lg:shrink-0 min-w-0 lg:h-full lg:border-r lg:border-slate-200 overflow-hidden bg-white ${
          mobileTab === 'itinerary' || mobileTab === 'budget' ? 'flex-1 lg:flex-none' : 'flex-none'
        }`}
      >
        <div className="shrink-0">
          <TripPlannerHeader
            tripId={tripId}
            tripName={customTripName ?? trip?.name ?? 'Hành trình ViGo'}
            startDate={trip?.startDate}
            endDate={trip?.endDate}
            currentUserRole={currentUserRole}
            canEditTrip={currentUserRole === 'ORGANIZER'}
            isEditLocked={isTripEditLocked}
            onUpdateName={async (newName) => {
              setCustomTripName(newName);
              try {
                const updatedTrip = await updateTripAsync({
                  tripId,
                  data: {
                    name: newName,
                    expectedCollaborationVersion: trip?.collaborationVersion ?? 0,
                  },
                });
                queryClient.setQueryData<TripResponse | undefined>(
                  TRIP_KEYS.detail(tripId),
                  updatedTrip
                );
                setCustomTripName(null);
              } catch (err) {
                setCustomTripName(null);
                await queryClient.invalidateQueries({ queryKey: TRIP_KEYS.detail(tripId) });
                throw err;
              }
            }}
            onOpenEditDateRange={
              currentUserRole === 'ORGANIZER'
                ? () => setIsDateRangeModalOpen(true)
                : undefined
            }
            viewMode={viewMode}
            onViewModeChange={setViewMode}
          />
        </div>

        {/* Left Body: Sub-Navigation Rail + Center Canvas (Cols 1 & 2) */}
        <div
          className={`flex-1 min-h-0 overflow-hidden bg-white ${
            mobileTab === 'itinerary' || mobileTab === 'budget' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* CỘT 1: Navigation Sidebar (Inline on xl+, slide-over drawer on lg, Bottom Bar on mobile) */}
          <TripSidebarNavigation
            className="hidden xl:flex"
            days={days}
            selectedDayId={selectedDayId}
            onSelectDay={setSelectedDayId}
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            estimatedBudget={trip?.estimatedBudget}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
          />

          {isTabletSidebarOpen && (
            <div className="fixed inset-0 z-40 hidden lg:flex xl:hidden">
              <div
                aria-hidden="true"
                onClick={() => setIsTabletSidebarOpen(false)}
                className="fixed inset-0 bg-ink-primary/40 backdrop-blur-2xs"
              />
              <div className="relative z-50 h-full shadow-2xl">
                <TripSidebarNavigation
                  days={days}
                  selectedDayId={selectedDayId}
                  onSelectDay={(dayId) => {
                    setSelectedDayId(dayId);
                    setIsTabletSidebarOpen(false);
                  }}
                  isCollapsed={false}
                  onToggleCollapse={() => setIsTabletSidebarOpen(false)}
                  estimatedBudget={trip?.estimatedBudget}
                  activeSection={activeSection}
                  onSectionChange={(section) => {
                    setActiveSection(section);
                    setIsTabletSidebarOpen(false);
                  }}
                />
              </div>
            </div>
          )}

          {/* CỘT 2: Main Workspace Canvas */}
          <section className="flex-1 lg:flex-none lg:w-[680px] xl:w-[740px] lg:shrink-0 bg-white flex flex-col h-full overflow-hidden">
            {/* Scrollable Work Area */}
            <div
              ref={scrollContainerRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-6"
            >
              {/* BẢNG Ý TƯỞNG / KHÁM PHÁ */}
              <div id="explore-section" className="space-y-4 scroll-mt-4">
                <div className="pb-2 border-b border-slate-100">
                  <h2 className="text-[36px] font-extrabold text-slate-900 tracking-tight leading-tight">
                    Khám phá
                  </h2>
                </div>
                <RecommendedTemplates compact destination={trip?.destination} days={days.length} budget={trip?.estimatedBudget} />
              </div>

              {/* LỊCH TRÌNH CHI TIẾT (ITINERARY TIMELINE) */}
              <div className="space-y-6 pt-2 scroll-mt-4" id="itinerary-section">
                {/* Itinerary Header */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsTabletSidebarOpen(true)}
                      aria-label="Mở mục lục lịch trình"
                      title="Mục lục"
                      className="hidden lg:inline-flex xl:hidden items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-2.5 py-1.5 text-sm font-semibold text-ink-primary hover:bg-card transition-colors cursor-pointer"
                    >
                      <Menu className="h-4 w-4" aria-hidden="true" />
                      <span>Mục lục</span>
                    </button>
                    <h2 className="text-[36px] font-extrabold text-slate-900 tracking-tight leading-tight">
                      Lịch trình
                    </h2>
                  </div>

                  {currentUserRole === 'ORGANIZER' ? (
                    <button
                      type="button"
                      onClick={() => setIsDateRangeModalOpen(true)}
                      className="flex items-center gap-1.5 bg-slate-100/90 hover:bg-slate-200/80 text-slate-700 hover:text-slate-900 text-sm font-semibold px-3 py-1.5 rounded-xl border border-slate-200/60 shadow-sm transition-colors cursor-pointer"
                      title="Nhấn để đổi khoảng ngày chuyến đi"
                    >
                      <Calendar className="h-3.5 w-3.5 text-slate-500" />
                      <span>{formatTripDateRangeShort(trip?.startDate, trip?.endDate, days)}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5 bg-slate-100/90 text-slate-700 text-sm font-semibold px-3 py-1.5 rounded-xl border border-slate-200/60 shadow-sm">
                      <Calendar className="h-3.5 w-3.5 text-slate-500" />
                      <span>{formatTripDateRangeShort(trip?.startDate, trip?.endDate, days)}</span>
                    </div>
                  )}
                </div>

                {/* Danh sách các ngày tuần tự liên tục (Continuous Days with Teal Bullets Timeline) */}
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={(e) => void handleDragEnd(e)}
                >
                  <div className="space-y-10">
                    {hydratedDays.map((day, dayIndex) => (
                      <TimelineDaySection
                        key={day.id}
                        day={day}
                        dayIndex={dayIndex}
                        isCollapsed={!!collapsedDays[day.id]}
                        viewMode={viewMode}
                        onToggleCollapse={() =>
                          setCollapsedDays((prev) => ({
                            ...prev,
                            [day.id]: !prev[day.id],
                          }))
                        }
                        onDeleteItem={handleDeleteItem}
                        onRemovePlaceFromItem={(id) => void handleRemovePlaceFromItem(id)}
                        votesByItemId={votesByItemId}
                        currentUserRole={currentUserRole}
                        onEditCost={(item) => setEditingCostItem(item)}
                        onEditTime={(item) => {
                          setEditingItemTarget({
                            item,
                            dayId: day.id,
                            dayLabel: day.label || `Ngày ${day.dayNumber || dayIndex + 1}`,
                            isLastDay: dayIndex === hydratedDays.length - 1,
                          });
                        }}
                        onOpenAddItem={(dayId) => {
                          setModalTargetDayId(dayId);
                          setIsAddModalOpen(true);
                        }}
                        routeLegsByFromItemId={routeLegsByDayId[day.id]}
                        routeVehicle={routeVehicle}
                        onRouteVehicleChange={setRouteVehicle}
                        placesById={placesById}
                        selectedItemId={selectedItemId}
                        onSelectItem={(itemId) => handleSelectItemFromTimeline(itemId, day.id)}
                        commentsByItemId={commentsByItemId}
                        onOpenItemComments={handleOpenItemComments}
                        onOpenPhotos={(item) => setPhotoTarget({ tripId, itemId: item.id })}
                        availableDays={availableDaysForMove}
                        onMoveItemToDay={(item, targetDayId) =>
                          void handleMoveItemToDay(item, targetDayId)
                        }
                        onAddQuickItem={(dayId, title, startTime, endTime, category) => {
                          const catItem = category ? getCategoryById(category) : undefined;
                          const categoryLabel = catItem ? catItem.name : category;
                          handleAddItem(
                            {
                              title,
                              startTime,
                              endTime,
                              note: categoryLabel ? `Danh mục: ${categoryLabel}` : '',
                              category: resolveActivityCategoryId(category),
                            },
                            dayId,
                            category
                          );
                        }}
                        onPreviewPlace={handlePreviewPlace}
                        onAttachPlaceToItem={handleAttachPlaceToItem}
                        onInspectSearchPlace={handleInspectSearchPlace}
                        destinationQuery={trip?.destination || ''}
                        latitude={effectiveLat}
                        longitude={effectiveLon}
                        tripId={tripId}
                        attachingSuggestionKey={attachingSuggestionKey}
                        onQuickAddFoodSuggestion={(targetItem, suggestion) =>
                          void handleQuickAddFoodSuggestion(targetItem, suggestion)
                        }
                        onInspectFoodSuggestion={handleInspectFoodSuggestion}
                      />
                    ))}
                  </div>
                </DndContext>

                {/* Divider between Itinerary and Budget */}
                <div className="border-t border-slate-200/80 my-8" />

                {/* Lập Ngân Sách Section (Matching User Specification) */}
                <TripBudgetSection
                  tripId={tripId}
                  estimatedBudget={trip?.estimatedBudget}
                  collaborationVersion={trip?.collaborationVersion ?? 0}
                  members={members}
                  currentUserId={currentUser?.id}
                  currentUserRole={currentUserRole}
                  onOpenMembersModal={() => setIsMembersModalOpen(true)}
                />
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* CỘT 3: Collaboration Right Panel (Full-Height Interactive Map & Discussion Drawer) */}
      <CollaborationRightPanel
        mapStyle={mapStyle}
        onMapStyleChange={setMapStyle}
        className={
            mobileTab === 'map' || mobileTab === 'poll'
              ? 'flex flex-1 min-h-0 lg:h-full'
              : 'hidden lg:flex lg:flex-1 lg:h-full'
          }
          tripId={tripId}
          currentDay={currentDay}
          allDays={hydratedDays}
          defaultCenter={
            effectiveLat !== undefined && effectiveLon !== undefined
              ? { latitude: effectiveLat, longitude: effectiveLon }
              : undefined
          }
          vehicle={routeVehicle}
          onVehicleChange={setRouteVehicle}
          routeData={currentDayRoute ?? null}
          isRouteLoading={isRouteLoading}
          isRouteError={isRouteError}
          routeError={currentRouteQuery?.error}
          onRetryRoute={() => void currentRouteQuery?.refetch()}
          previewPlace={previewPlace}
          onClearPreview={() => setPreviewPlace(null)}
          onExplorePlaces={() => setIsExploreOpen(true)}
          onReloadPlaces={() => void ensurePlacesLoaded(hydratedDays.flatMap((day) => day.items.map((item) => item.placeId).filter((id): id is string => !!id)))}
          inspectedFoodSuggestion={inspectedFoodSuggestion}
          onCloseInspectedFoodSuggestion={() => setInspectedFoodSuggestion(null)}
          previewSearchPlace={
            inspectedSearchPlace
              ? {
                  item: inspectedSearchPlace.item,
                  place: inspectedSearchPlace.place,
                  hasPendingPoll: (votesByItemId[inspectedSearchPlace.item.id] || []).some(
                    (v) => v.resolutionState === 'PENDING'
                  ),
                  isBusy: isProposingSearchPlace,
                }
              : null
          }
          onClosePreviewSearchPlace={() => setInspectedSearchPlace(null)}
          onProposeSearchPlace={(item, place) =>
            void handleProposeInspectedSearchPlace(item, place)
          }
          onQuickAddFoodSuggestion={(targetItem, suggestion) =>
            void handleQuickAddFoodSuggestion(targetItem, suggestion)
          }
          onProposeFoodSuggestionToVote={(targetItem, suggestion) =>
            void handleProposeFoodSuggestionToVote(targetItem, suggestion)
          }
          attachingSuggestionKey={attachingSuggestionKey}
          canWriteItinerary={currentUserRole === 'ORGANIZER' || currentUserRole === 'MEMBER'}
          onClearSelectedItem={() => setSelectedItemId(null)}
          onOpenItemComments={handleOpenItemComments}
          selectedItemId={selectedItemId}
          onSelectItem={handleSelectItemFromMap}
          activeTab={rightPanelTab}
          onActiveTabChange={(tab) => {
            setRightPanelTab(tab);
            if (window.innerWidth < 1024) {
              setMobileTab(tab === 'map' ? 'map' : 'poll');
            }
          }}
          focusedCommentItemId={focusedCommentItemId}
          onClearFocusedCommentItem={() => setFocusedCommentItemId(null)}
          voteCards={voteCards}
          placesById={placesById}
          commentsByItemId={commentsByItemId}
          currentUserId={currentUser?.id}
          currentUserRole={currentUserRole}
          isVotesLoading={isVotesLoading}
          busyVoteId={busyVoteId}
          onRefreshVotes={() => void loadAllVotes(days)}
          onDropPlace={handleDropPlaceToVoting}
          onOpenCreatePoll={() => {
            setPollInitialPlace(null);
            setPollInitialItemId(
              selectedItemId ??
                (currentDay?.items.find((item) => !item.placeId) || currentDay?.items[0])?.id
            );
            setIsPollModalOpen(true);
          }}
          onCastBallot={handleCastBallot}
          onWithdrawBallot={handleWithdrawBallot}
          onCloseVote={handleCloseVote}
          onConfirmVote={handleConfirmVote}
          onReopenVote={handleReopenVote}
          onCancelVote={handleCancelVote}
          onUpdateDeadline={handleUpdateDeadline}
          onCreateComment={handleCreateComment}
          onUpdateComment={handleUpdateComment}
          onDeleteComment={handleDeleteComment}
        />

      {/* Mobile Bottom Navigation Bar (< lg) */}
      <nav
        aria-label="Điều hướng di động"
        className="lg:hidden fixed bottom-0 left-0 right-0 min-h-14 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] bg-white border-t border-slate-200 z-40 grid grid-cols-4 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]"
      >
        <button
          type="button"
          aria-current={mobileTab === 'itinerary' ? 'page' : undefined}
          onClick={() => {
            setMobileTab('itinerary');
            requestAnimationFrame(() => {
              document.getElementById('itinerary-section')?.scrollIntoView({ behavior: 'smooth' });
            });
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
            mobileTab === 'itinerary' ? 'text-primary font-bold' : 'text-slate-500 font-semibold'
          }`}
        >
          {mobileTab === 'itinerary' && (
            <span className="absolute top-0 left-3 right-3 h-0.5 rounded-full bg-primary" aria-hidden="true" />
          )}
          <Calendar className="h-4 w-4" />
          <span>Lịch trình</span>
        </button>

        <button
          type="button"
          aria-current={mobileTab === 'poll' ? 'page' : undefined}
          onClick={() => {
            setMobileTab('poll');
            setRightPanelTab('poll');
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
            mobileTab === 'poll' ? 'text-primary font-bold' : 'text-slate-500 font-semibold'
          }`}
        >
          {mobileTab === 'poll' && (
            <span className="absolute top-0 left-3 right-3 h-0.5 rounded-full bg-primary" aria-hidden="true" />
          )}
          <div className="relative">
            <MessageSquare className="h-4 w-4" />
            {voteCards.filter((c) => c.vote.resolutionState === 'PENDING').length > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center">
                {voteCards.filter((c) => c.vote.resolutionState === 'PENDING').length}
              </span>
            )}
          </div>
          <span>Thảo luận</span>
        </button>

        <button
          type="button"
          aria-current={mobileTab === 'map' ? 'page' : undefined}
          onClick={() => {
            setMobileTab('map');
            setRightPanelTab('map');
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
            mobileTab === 'map' ? 'text-primary font-bold' : 'text-slate-500 font-semibold'
          }`}
        >
          {mobileTab === 'map' && (
            <span className="absolute top-0 left-3 right-3 h-0.5 rounded-full bg-primary" aria-hidden="true" />
          )}
          <MapPin className="h-4 w-4" />
          <span>Bản đồ</span>
        </button>

        <button
          type="button"
          aria-current={mobileTab === 'budget' ? 'page' : undefined}
          onClick={() => {
            setMobileTab('budget');
            requestAnimationFrame(() => {
              document.getElementById('budget-section')?.scrollIntoView({ behavior: 'smooth' });
            });
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
            mobileTab === 'budget' ? 'text-primary font-bold' : 'text-slate-500 font-semibold'
          }`}
        >
          {mobileTab === 'budget' && (
            <span className="absolute top-0 left-3 right-3 h-0.5 rounded-full bg-primary" aria-hidden="true" />
          )}
          <Wallet className="h-4 w-4" />
          <span>Ngân sách</span>
        </button>
      </nav>

      {/* Modals */}
      <AddItineraryItemModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={(data, category) =>
          handleAddItem(data, modalTargetDayId || selectedDayId, category)
        }
        dayLabel={activeTargetDay?.label || `Ngày ${activeTargetDay?.dayNumber || 1}`}
      />

      <EditItineraryItemModal
        isOpen={!!editingItemTarget}
        onClose={() => setEditingItemTarget(null)}
        item={editingItemTarget?.item || null}
        dayLabel={editingItemTarget?.dayLabel}
        isLastDay={editingItemTarget?.isLastDay}
        onSubmit={handleUpdateItem}
      />

      {photoActivity && <Suspense fallback={<Modal title="Ảnh của hoạt động" onClose={() => setPhotoTarget(null)}><p role="status" className="text-sm text-ink-secondary">Đang mở album ảnh…</p></Modal>}>
        <ActivityPhotosModal key={`${tripId}:${photoActivity.id}:${currentUser?.id}`} tripId={tripId} itemId={photoActivity.id} activityTitle={photoActivity.title} dayLabel={photoDay?.label} role={currentUserRole} members={members} onClose={() => setPhotoTarget(null)} />
      </Suspense>}

      <CreatePollModal
        isOpen={isPollModalOpen}
        onClose={() => setIsPollModalOpen(false)}
        days={hydratedDays}
        votesByItemId={votesByItemId}
        currentUserRole={currentUserRole}
        initialItemId={pollInitialItemId}
        initialPlace={pollInitialPlace}
        destinationQuery={trip?.destination || ''}
        latitude={effectiveLat}
        longitude={effectiveLon}
        onSubmit={async ({
          itemId,
          place,
          expiresAt,
          runoffDurationSeconds,
          comment,
        }) => {
          await handleProposePlaceToVote(itemId, {
            externalPlaceId: place.externalPlaceId,
            name: place.name,
            expiresAt,
            runoffDurationSeconds,
            comment,
          });
        }}
      />

      {isExploreOpen && <Modal title="Khám phá địa điểm" maxWidth="lg" onClose={() => setIsExploreOpen(false)}>
        <PlaceSearch destination={trip?.destination || ''} latitude={effectiveLat} longitude={effectiveLon} showCategories canSelect={currentUserRole === 'ORGANIZER' || currentUserRole === 'MEMBER'} onPreview={handlePreviewPlace}
          onSelect={(place) => { setIsExploreOpen(false); setPollInitialPlace(place); setPollInitialItemId((currentDay?.items.find((item) => !item.placeId) || currentDay?.items[0])?.id || ''); setIsPollModalOpen(true); }} />
      </Modal>}

      <AddExpenseModal
        isOpen={!!editingCostItem}
        onClose={() => setEditingCostItem(null)}
        members={members}
        currentUserId={currentUser?.id}
        initialExpense={editingLinkedExpense}
        defaultValues={editingCostDefaults}
        readOnly={!!editingLinkedExpense && !canDeleteEditingLinkedExpense}
        isSubmitting={
          createExpenseMutation.isPending ||
          updateExpenseMutation.isPending ||
          deleteExpenseMutation.isPending
        }
        onSubmit={handleSaveActivityCost}
        onDelete={canDeleteEditingLinkedExpense ? handleDeleteActivityCost : undefined}
      />
      <TripMembersModal
        tripId={tripId}
        isOpen={isMembersModalOpen}
        onClose={() => setIsMembersModalOpen(false)}
      />
      <EditTripDateRangeModal
        isOpen={isDateRangeModalOpen}
        onClose={() => setIsDateRangeModalOpen(false)}
        tripId={tripId}
        initialStartDate={trip?.startDate}
        initialEndDate={trip?.endDate}
        currentDaysCount={days.length}
        onSuccess={handleDateRangeUpdated}
      />
      <DeleteActivityModal
        isOpen={!!deletingItem}
        onClose={() => setDeletingItem(null)}
        tripId={tripId}
        item={deletingItem}
        onSuccess={(deletedItemId) => {
          setDays((prevDays) =>
            prevDays.map((d) => ({
              ...d,
              items: (d.items || []).filter((it) => it.id !== deletedItemId),
            }))
          );
          setSelectedItemId((prev) => (prev === deletedItemId ? null : prev));
          setDeletingItem(null);
        }}
      />
    </div>
  );
}
