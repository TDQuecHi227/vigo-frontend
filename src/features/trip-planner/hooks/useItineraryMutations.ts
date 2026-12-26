import { useState, useCallback, type Dispatch, type SetStateAction } from 'react';
import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { resolvedPlaceOptions } from '@/features/place/hooks/usePlaceSearch';
import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import type { TripRole } from '@/features/trip/types/trip.types';
import { itineraryApi } from '../api/itineraryApi';
import { extractVoteErrorMessage } from '../api/voteApi';
import { ACTIVITY_CATEGORIES } from '../constants/activityCategories';
import type {
  CreateItineraryItemRequest,
  FoodSuggestionItem,
  ItineraryDay,
  ItineraryItemResponse,
  UpdateItineraryItemRequest,
} from '../types/planner.types';
import { getFoodSuggestionKey } from '../utils/placeHelpers';
import {
  extractCategoryFromNote,
  recalculateReorderedTimes,
  toResolvedPlaceFromSuggestion,
} from '../utils/itineraryHelpers';

interface EditingItemTarget {
  item: ItineraryItemResponse;
  dayId: string;
  dayLabel: string;
  isLastDay: boolean;
}

interface UseItineraryMutationsParams {
  tripId: string;
  days: ItineraryDay[];
  setDays: Dispatch<SetStateAction<ItineraryDay[]>>;
  modalTargetDayId: string;
  selectedDayId: string;
  currentUserRole?: TripRole;
  loadItinerary: (showLoader?: boolean) => Promise<ItineraryDay[]>;
  registerPlace: (place: ResolvedPlaceResponse) => void;
  setIsAddModalOpen: Dispatch<SetStateAction<boolean>>;
  setEditingItemTarget: Dispatch<SetStateAction<EditingItemTarget | null>>;
  onSuggestionAttached: (itemId: string) => void;
}

export function useItineraryMutations({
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
  onSuggestionAttached,
}: UseItineraryMutationsParams) {
  const queryClient = useQueryClient();
  const [attachingSuggestionKey, setAttachingSuggestionKey] = useState<string | null>(null);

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
          const parsed = extractVoteErrorMessage(
            err,
            'Không thể sắp xếp lại thứ tự hoạt động.'
          );
          toast.error(parsed.message);
          await loadItinerary(false);
        }
        return;
      }

      const targetDay = days.find((d) => d.id === targetDayId);
      const targetSorted = [...(targetDay?.items || [])].sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0)
      );
      const overIndex = targetSorted.findIndex((i) => i.id === String(over.id));
      const targetOrder = overIndex >= 0 ? overIndex + 1 : targetSorted.length + 1;

      await handleMoveItemToDay(draggedItem, targetDayId, targetOrder);
    },
    [tripId, days, setDays, loadItinerary, handleMoveItemToDay]
  );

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
            return {
              ...d,
              items: [
                ...(d.items || []),
                {
                  ...newItem,
                  category: category || newItem.category,
                },
              ],
            };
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
          setEditingItemTarget((prev) => (prev ? { ...prev, item: latestItem } : null));
        } else {
          setEditingItemTarget(null);
        }
      }
      throw new Error(parsed.message, { cause: err });
    }
  };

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
            if (!isKnownId) {
              const extracted = extractCategoryFromNote(it.note);
              if (extracted && ACTIVITY_CATEGORIES.some((c) => c.id === extracted)) {
                category = extracted;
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

        registerPlace(resolvedPlace);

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

        onSuggestionAttached(item.id);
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
    [tripId, currentUserRole, queryClient, registerPlace, setDays, onSuggestionAttached, loadItinerary]
  );

  return {
    sensors,
    attachingSuggestionKey,
    handleMoveItemToDay,
    handleDragEnd,
    handleAddItem,
    handleUpdateItem,
    handleRemovePlaceFromItem,
    handleQuickAddFoodSuggestion,
  };
}
