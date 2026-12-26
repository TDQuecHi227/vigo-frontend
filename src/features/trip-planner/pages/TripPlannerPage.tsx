import { lazy, Suspense, useState, useEffect, useMemo, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useQueries, useQueryClient } from '@tanstack/react-query';
import { addDays, endOfDay, parseISO } from 'date-fns';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import { useTripById, useTripMembers, useUpdateTrip, TRIP_KEYS } from '@/features/trip/hooks/useTrips';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { TripMembersModal } from '@/features/trip/components/TripMembersModal';
import { placeApi } from '@/features/place/api/placeApi';
import type {
  PlaceSearchResult,
  ResolvedPlaceResponse,
} from '@/features/place/types/place.types';
import type { TripResponse, TripRole } from '@/features/trip/types/trip.types';
import { hasCoordinates } from '@/features/place/utils/placePresentation';
import { PlaceSearch } from '@/features/place/components/PlaceSearch';
import { placeKeys, resolvedPlaceOptions } from '@/features/place/hooks/usePlaceSearch';
import {
  getFinanceErrorMessage,
  useCreateExpense,
  useDeleteExpense,
  useTripExpenses,
  useUpdateExpense,
} from '@/features/finance/hooks/useFinance';
import type { CreateExpenseRequest } from '@/features/finance/types/finance.types';
import { AddExpenseModal } from '@/features/finance/components/AddExpenseModal';
import { dayRouteOptions } from '../hooks/useDayRoute';
import { useItineraryManager } from '../hooks/useItineraryManager';
import { useItineraryMutations } from '../hooks/useItineraryMutations';
import { useVoteAndCommentActions } from '../hooks/useVoteAndCommentActions';
import type {
  FoodSuggestionItem,
  InspectedFoodSuggestion,
  ItineraryItemResponse,
  RouteLegResponse,
} from '../types/planner.types';
import type { DroppedPlaceData } from '../types/vote.types';
import type { MapStyleId } from '../constants/mapStyles';
import { routeMatches } from '../utils/routeStops';
import { formatDayDisplay } from '../utils/formatters';
import { mapItemCategoryToExpense, toResolvedPlaceFromSuggestion } from '../utils/itineraryHelpers';
import { TripPlannerHeader } from '../components/TripPlannerHeader';
import { TripSidebarNavigation } from '../components/TripSidebarNavigation';
import { TripItineraryCanvas } from '../components/TripItineraryCanvas';
import { TripMobileBottomNav, type MobilePlannerTab } from '../components/TripMobileBottomNav';
import { CollaborationRightPanel } from '../components/CollaborationRightPanel';
import { AddItineraryItemModal } from '../components/AddItineraryItemModal';
import { EditItineraryItemModal } from '../components/EditItineraryItemModal';
import { EditTripDateRangeModal } from '../components/EditTripDateRangeModal';
import { CreatePollModal } from '../components/CreatePollModal';
import { DeleteActivityModal } from '../components/DeleteActivityModal';
import type { SelectedPlaceData } from '../components/PlaceSearchDropdown';

const ActivityPhotosModal = lazy(() => import('@/features/photos/components/ActivityPhotosModal'));

export default function TripPlannerPage() {
  const { tripId = '' } = useParams<{ tripId: string }>();
  const queryClient = useQueryClient();
  const { data: trip, isLoading: isTripLoading } = useTripById(tripId);
  const { data: members = [] } = useTripMembers(tripId);
  const currentUser = useAuthStore((state) => state.user);
  const { data: tripExpenses } = useTripExpenses(tripId);
  const createExpenseMutation = useCreateExpense(tripId);
  const updateExpenseMutation = useUpdateExpense(tripId);
  const deleteExpenseMutation = useDeleteExpense(tripId);
  const { mutateAsync: updateTripAsync } = useUpdateTrip();

  // Clear legacy Geoapify area cache if present
  useEffect(() => {
    if (!tripId) return;
    try {
      localStorage.removeItem(`vigo_trip_area_${tripId}`);
    } catch {
      // ignore storage errors
    }
  }, [tripId]);

  const { data: destinations = [] } = useQuery({
    queryKey: placeKeys.destinations(trip?.destination?.trim() || ''),
    queryFn: ({ signal }) => placeApi.getDestinations(trip!.destination.trim(), signal),
    enabled: !!trip?.destination?.trim(),
    staleTime: 300_000,
    retry: false,
  });
  const center = hasCoordinates(trip) ? trip : destinations.find(hasCoordinates);
  const effectiveLat = center?.latitude ?? undefined;
  const effectiveLon = center?.longitude ?? undefined;

  const [nowTs] = useState(() => Date.now());
  const isTripEditLocked = useMemo(() => {
    const refDate = trip?.endDate || trip?.startDate;
    if (!refDate) return false;
    try {
      return nowTs > endOfDay(addDays(parseISO(refDate), 3)).getTime();
    } catch {
      return false;
    }
  }, [trip?.endDate, trip?.startDate, nowTs]);

  const currentUserRole: TripRole | undefined = useMemo(() => {
    const found = members.find((m) => m.userId === currentUser?.id);
    if (isTripEditLocked && found?.role) return 'VIEWER';
    return found?.role;
  }, [members, currentUser?.id, isTripEditLocked]);

  // UI & Modal states
  const [previewPlace, setPreviewPlace] = useState<ResolvedPlaceResponse | null>(null);
  const [inspectedFoodSuggestion, setInspectedFoodSuggestion] =
    useState<InspectedFoodSuggestion | null>(null);
  const [inspectedSearchPlace, setInspectedSearchPlace] = useState<{
    item: ItineraryItemResponse;
    place: ResolvedPlaceResponse;
  } | null>(null);
  const [isProposingSearchPlace, setIsProposingSearchPlace] = useState(false);
  const [isExploreOpen, setIsExploreOpen] = useState(false);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isTabletSidebarOpen, setIsTabletSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<'overview' | 'itinerary' | 'budget'>('overview');
  const [viewMode, setViewMode] = useState<'photo' | 'list'>('list');
  const [collapsedDays, setCollapsedDays] = useState<Record<string, boolean>>({});
  const [routeVehicle, setRouteVehicle] = useState<'car' | 'bike'>('car');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<MobilePlannerTab>('itinerary');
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
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isPollModalOpen, setIsPollModalOpen] = useState(false);
  const [pollInitialItemId, setPollInitialItemId] = useState<string | undefined>(undefined);
  const [pollInitialPlace, setPollInitialPlace] = useState<PlaceSearchResult | null>(null);

  useEffect(() => {
    if (!isTabletSidebarOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsTabletSidebarOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isTabletSidebarOpen]);

  const handleClearRemovedSelectedItem = useCallback((removedIds: string[]) => {
    setSelectedItemId((prev) => (prev && removedIds.includes(prev) ? null : prev));
  }, []);

  const {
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
  } = useItineraryManager({
    tripId,
    members,
    currentUserId: currentUser?.id,
    tripExpenses,
    onClearSelectedItem: handleClearRemovedSelectedItem,
  });

  const handleSuggestionAttached = useCallback((itemId: string) => {
    setSelectedItemId(itemId);
    setInspectedFoodSuggestion(null);
    setPreviewPlace(null);
  }, []);

  const {
    sensors,
    attachingSuggestionKey,
    handleMoveItemToDay,
    handleDragEnd,
    handleAddItem,
    handleUpdateItem,
    handleRemovePlaceFromItem,
    handleQuickAddFoodSuggestion,
  } = useItineraryMutations({
    tripId,
    days,
    setDays,
    modalTargetDayId,
    selectedDayId,
    currentUserRole,
    loadItinerary,
    registerPlace,
    setIsAddModalOpen,
    setEditingItemTarget,
    onSuggestionAttached: handleSuggestionAttached,
  });

  const {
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
  } = useVoteAndCommentActions({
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
  });

  // Linked expense helpers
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
        await updateExpenseMutation.mutateAsync({ expenseId: editingLinkedExpense.id, data: payload });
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

  // Derived selection & route queries
  const currentDay = hydratedDays.find((d) => d.id === selectedDayId) || hydratedDays[0];
  const photoDay =
    photoTarget?.tripId === tripId
      ? hydratedDays.find((day) => day.items.some((item) => item.id === photoTarget.itemId))
      : undefined;
  const photoActivity = photoDay?.items.find((item) => item.id === photoTarget?.itemId);
  const activeTargetDay =
    hydratedDays.find((d) => d.id === (modalTargetDayId || selectedDayId)) || currentDay;

  const availableDaysForMove = useMemo(
    () =>
      hydratedDays.map((d, idx) => ({
        id: d.id,
        label: d.label || formatDayDisplay(d.date, d.dayNumber || idx + 1),
      })),
    [hydratedDays]
  );

  const routeQueries = useQueries({
    queries: hydratedDays.map((day) =>
      dayRouteOptions(tripId, day, routeVehicle, placesById, day.id === currentDay?.id)
    ),
  });
  const currentRouteQuery = routeQueries[hydratedDays.findIndex((day) => day.id === currentDay?.id)];
  const routeLegsByDayId: Record<string, Record<string, RouteLegResponse>> = Object.fromEntries(
    hydratedDays.map((day, index) => {
      const route = routeQueries[index]?.data;
      return [
        day.id,
        Object.fromEntries(
          (routeMatches(route, day, routeVehicle, placesById) ? route!.legs : []).map((leg) => [
            leg.fromItemId,
            leg,
          ])
        ),
      ];
    })
  );

  // Cross-panel selection & inspection handlers
  const handlePreviewPlace = (place: ResolvedPlaceResponse) => {
    setInspectedFoodSuggestion(null);
    setInspectedSearchPlace(null);
    setPreviewPlace(place);
    setIsExploreOpen(false);
    setRightPanelTab('map');
    if (window.innerWidth < 1024) setMobileTab('map');
  };

  const handleSelectItemFromTimeline = useCallback((itemId: string, dayId: string) => {
    setInspectedFoodSuggestion(null);
    setInspectedSearchPlace(null);
    setPreviewPlace(null);
    setSelectedItemId(itemId);
    setSelectedDayId(dayId);
    setRightPanelTab('map');
    if (window.innerWidth < 1024) setMobileTab('map');
  }, [setSelectedDayId]);

  const handleSelectItemFromMap = useCallback((itemId: string, dayId: string) => {
    setInspectedFoodSuggestion(null);
    setInspectedSearchPlace(null);
    setPreviewPlace(null);
    setSelectedItemId(itemId);
    setSelectedDayId(dayId);
    setCollapsedDays((prev) => ({ ...prev, [dayId]: false }));
    if (window.innerWidth < 1024) setMobileTab('itinerary');
    requestAnimationFrame(() => {
      document.getElementById(`timeline-item-${itemId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
  }, [setSelectedDayId]);

  const handleOpenItemComments = useCallback((itemId: string) => {
    setFocusedCommentItemId(itemId);
    setRightPanelTab('poll');
    if (window.innerWidth < 1024) setMobileTab('poll');
    requestAnimationFrame(() => {
      const target =
        document.getElementById(`vote-card-item-${itemId}`) ||
        document.getElementById('focused-item-comments');
      target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }, []);

  const handleAttachPlaceToItem = (itemId: string, place: SelectedPlaceData) => {
    if (currentUserRole !== 'ORGANIZER' && currentUserRole !== 'MEMBER') {
      toast.error('Bạn chỉ có quyền xem chuyến đi này.');
      return;
    }
    if (!place.externalPlaceId) {
      toast.error('Vui lòng chọn địa điểm hợp lệ từ danh sách tìm kiếm.');
      return;
    }
    setPollInitialItemId(itemId);
    setPollInitialPlace({
      externalPlaceId: place.externalPlaceId,
      name: place.title,
      address: place.address || '',
      latitude: place.latitude,
      longitude: place.longitude,
      categoryLabel: place.category,
    });
    setIsPollModalOpen(true);
  };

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
    if (window.innerWidth < 1024) setMobileTab('map');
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
      if (window.innerWidth < 1024) setMobileTab('map');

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
              prev && prev.externalPlaceId === resolved.externalPlaceId ? resolved : prev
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
        if (window.innerWidth < 1024) setMobileTab('poll');
      } finally {
        setIsProposingSearchPlace(false);
      }
    },
    [handleProposePlaceToVote]
  );

  const handleProposeFoodSuggestionToVote = useCallback(
    async (item: ItineraryItemResponse, suggestion: FoodSuggestionItem) => {
      if (suggestion.placeId) {
        registerPlace(toResolvedPlaceFromSuggestion(suggestion, suggestion.placeId));
      }
      await handleProposePlaceToVote(item.id, {
        placeId: suggestion.placeId || undefined,
        externalPlaceId: suggestion.externalPlaceId || undefined,
        name: suggestion.name,
      });
      setInspectedFoodSuggestion(null);
      setPreviewPlace(null);
      setRightPanelTab('poll');
      if (window.innerWidth < 1024) setMobileTab('poll');
    },
    [registerPlace, handleProposePlaceToVote]
  );

  const handleDropPlaceToVoting = (data: DroppedPlaceData) => {
    if (currentUserRole === 'VIEWER') {
      toast.error('Bạn chỉ có quyền xem chuyến đi này.');
      return;
    }
    const externalPlaceId = data.externalPlaceId || data.id || '';
    if (!externalPlaceId) {
      toast.error('Địa điểm kéo thả chưa có mã định danh hợp lệ.');
      return;
    }
    setPollInitialItemId(data.itemId);
    setPollInitialPlace({
      externalPlaceId,
      name: data.title || data.name || 'Địa điểm đề xuất',
      address: data.address || '',
      latitude: data.latitude,
      longitude: data.longitude,
      categoryLabel: data.category,
    });
    setIsPollModalOpen(true);
  };

  const handleDeleteItem = (itemId: string) => {
    const item = days.flatMap((d) => d.items || []).find((it) => it.id === itemId);
    setDeletingItem(item || { id: itemId, title: 'Hoạt động', order: 0 });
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

        {/* Left Body: Navigation Sidebar + Itinerary Canvas */}
        <div
          className={`flex-1 min-h-0 overflow-hidden bg-white ${
            mobileTab === 'itinerary' || mobileTab === 'budget' ? 'flex' : 'hidden lg:flex'
          }`}
        >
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

          <TripItineraryCanvas
            tripId={tripId}
            trip={trip}
            days={days}
            hydratedDays={hydratedDays}
            selectedDayId={selectedDayId}
            onSelectDayId={setSelectedDayId}
            onActiveSectionChange={setActiveSection}
            viewMode={viewMode}
            collapsedDays={collapsedDays}
            onToggleCollapseDay={(dayId) =>
              setCollapsedDays((prev) => ({ ...prev, [dayId]: !prev[dayId] }))
            }
            onOpenTabletSidebar={() => setIsTabletSidebarOpen(true)}
            onOpenDateRangeModal={() => setIsDateRangeModalOpen(true)}
            sensors={sensors}
            onDragEnd={(e) => void handleDragEnd(e)}
            currentUserId={currentUser?.id}
            currentUserRole={currentUserRole}
            members={members}
            votesByItemId={votesByItemId}
            commentsByItemId={commentsByItemId}
            placesById={placesById}
            routeLegsByDayId={routeLegsByDayId}
            routeVehicle={routeVehicle}
            onRouteVehicleChange={setRouteVehicle}
            selectedItemId={selectedItemId}
            availableDaysForMove={availableDaysForMove}
            effectiveLat={effectiveLat}
            effectiveLon={effectiveLon}
            attachingSuggestionKey={attachingSuggestionKey}
            onDeleteItem={handleDeleteItem}
            onRemovePlaceFromItem={(id) => void handleRemovePlaceFromItem(id)}
            onEditCost={setEditingCostItem}
            onEditTime={(item, dayId, dayLabel, isLastDay) =>
              setEditingItemTarget({ item, dayId, dayLabel, isLastDay })
            }
            onOpenAddItem={(dayId) => {
              setModalTargetDayId(dayId);
              setIsAddModalOpen(true);
            }}
            onSelectItemFromTimeline={handleSelectItemFromTimeline}
            onOpenItemComments={handleOpenItemComments}
            onOpenPhotos={(item) => setPhotoTarget({ tripId, itemId: item.id })}
            onMoveItemToDay={(item, targetDayId) => void handleMoveItemToDay(item, targetDayId)}
            onAddItem={(data, dayId, category) => void handleAddItem(data, dayId, category)}
            onPreviewPlace={handlePreviewPlace}
            onAttachPlaceToItem={handleAttachPlaceToItem}
            onInspectSearchPlace={handleInspectSearchPlace}
            onQuickAddFoodSuggestion={(targetItem, suggestion) =>
              void handleQuickAddFoodSuggestion(targetItem, suggestion)
            }
            onInspectFoodSuggestion={handleInspectFoodSuggestion}
            onOpenMembersModal={() => setIsMembersModalOpen(true)}
          />
        </div>
      </div>

      {/* Right Column: Interactive Map & Discussion Panel */}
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
        routeData={currentRouteQuery?.data ?? null}
        isRouteLoading={currentRouteQuery?.isFetching || false}
        isRouteError={currentRouteQuery?.isError || false}
        routeError={currentRouteQuery?.error}
        onRetryRoute={() => void currentRouteQuery?.refetch()}
        previewPlace={previewPlace}
        onClearPreview={() => setPreviewPlace(null)}
        onExplorePlaces={() => setIsExploreOpen(true)}
        onReloadPlaces={() =>
          void ensurePlacesLoaded(
            hydratedDays.flatMap((day) =>
              day.items.map((item) => item.placeId).filter((id): id is string => !!id)
            )
          )
        }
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

      <TripMobileBottomNav
        mobileTab={mobileTab}
        pendingVoteCount={voteCards.filter((c) => c.vote.resolutionState === 'PENDING').length}
        onSelectTab={(tab) => {
          setMobileTab(tab);
          if (tab === 'poll' || tab === 'map') {
            setRightPanelTab(tab);
          }
        }}
      />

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

      {photoActivity && (
        <Suspense
          fallback={
            <Modal title="Ảnh của hoạt động" onClose={() => setPhotoTarget(null)}>
              <p role="status" className="text-sm text-ink-secondary">
                Đang mở album ảnh…
              </p>
            </Modal>
          }
        >
          <ActivityPhotosModal
            key={`${tripId}:${photoActivity.id}:${currentUser?.id}`}
            tripId={tripId}
            itemId={photoActivity.id}
            activityTitle={photoActivity.title}
            dayLabel={photoDay?.label}
            role={currentUserRole}
            members={members}
            onClose={() => setPhotoTarget(null)}
          />
        </Suspense>
      )}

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
        onSubmit={async ({ itemId, place, expiresAt, runoffDurationSeconds, comment }) => {
          await handleProposePlaceToVote(itemId, {
            externalPlaceId: place.externalPlaceId,
            name: place.name,
            expiresAt,
            runoffDurationSeconds,
            comment,
          });
        }}
      />

      {isExploreOpen && (
        <Modal title="Khám phá địa điểm" maxWidth="lg" onClose={() => setIsExploreOpen(false)}>
          <PlaceSearch
            destination={trip?.destination || ''}
            latitude={effectiveLat}
            longitude={effectiveLon}
            showCategories
            canSelect={currentUserRole === 'ORGANIZER' || currentUserRole === 'MEMBER'}
            onPreview={handlePreviewPlace}
            onSelect={(place) => {
              setIsExploreOpen(false);
              setPollInitialPlace(place);
              setPollInitialItemId(
                (currentDay?.items.find((item) => !item.placeId) || currentDay?.items[0])?.id || ''
              );
              setIsPollModalOpen(true);
            }}
          />
        </Modal>
      )}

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
