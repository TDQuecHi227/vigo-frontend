import { useRef } from 'react';
import {
  DndContext,
  closestCenter,
  type DragEndEvent,
  type SensorDescriptor,
  type SensorOptions,
} from '@dnd-kit/core';
import { Calendar, Menu } from 'lucide-react';
import { RecommendedTemplates } from '@/features/templates/components/RecommendedTemplates';
import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import type { TripMemberResponse, TripResponse, TripRole } from '@/features/trip/types/trip.types';
import type {
  CreateItineraryItemRequest,
  FoodSuggestionItem,
  InspectedFoodSuggestion,
  ItineraryDay,
  ItineraryItemResponse,
  RouteLegResponse,
} from '../types/planner.types';
import type { CommentResponse, VoteResponse } from '../types/vote.types';
import { TimelineDaySection } from './TimelineDaySection';
import { TripBudgetSection } from './TripBudgetSection';
import type { SelectedPlaceData } from './PlaceSearchDropdown';
import { getCategoryById, resolveActivityCategoryId } from '../constants/activityCategories';
import { formatTripDateRangeShort } from '../utils/formatters';

interface TripItineraryCanvasProps {
  tripId: string;
  trip?: TripResponse;
  days: ItineraryDay[];
  hydratedDays: ItineraryDay[];
  selectedDayId: string;
  onSelectDayId: (dayId: string) => void;
  onActiveSectionChange: (section: 'overview' | 'itinerary' | 'budget') => void;
  viewMode: 'photo' | 'list';
  collapsedDays: Record<string, boolean>;
  onToggleCollapseDay: (dayId: string) => void;
  onOpenTabletSidebar: () => void;
  onOpenDateRangeModal: () => void;
  sensors: SensorDescriptor<SensorOptions>[];
  onDragEnd: (event: DragEndEvent) => void;
  currentUserId?: string;
  currentUserRole?: TripRole;
  members: TripMemberResponse[];
  votesByItemId: Record<string, VoteResponse[]>;
  commentsByItemId: Record<string, CommentResponse[]>;
  placesById: Record<string, ResolvedPlaceResponse>;
  routeLegsByDayId: Record<string, Record<string, RouteLegResponse>>;
  routeVehicle: 'car' | 'bike';
  onRouteVehicleChange: (vehicle: 'car' | 'bike') => void;
  selectedItemId: string | null;
  availableDaysForMove: { id: string; label: string }[];
  effectiveLat?: number;
  effectiveLon?: number;
  attachingSuggestionKey: string | null;
  onDeleteItem: (itemId: string) => void;
  onRemovePlaceFromItem: (itemId: string) => void;
  onEditCost: (item: ItineraryItemResponse) => void;
  onEditTime: (item: ItineraryItemResponse, dayId: string, dayLabel: string, isLastDay: boolean) => void;
  onOpenAddItem: (dayId: string) => void;
  onSelectItemFromTimeline: (itemId: string, dayId: string) => void;
  onOpenItemComments: (itemId: string) => void;
  onOpenPhotos: (item: ItineraryItemResponse) => void;
  onMoveItemToDay: (item: ItineraryItemResponse, targetDayId: string) => void;
  onAddItem: (data: CreateItineraryItemRequest, dayId?: string, category?: string) => void;
  onPreviewPlace: (place: ResolvedPlaceResponse) => void;
  onAttachPlaceToItem: (itemId: string, place: SelectedPlaceData) => void;
  onInspectSearchPlace: (item: ItineraryItemResponse, place: SelectedPlaceData) => void;
  onQuickAddFoodSuggestion: (item: ItineraryItemResponse, suggestion: FoodSuggestionItem) => void;
  onInspectFoodSuggestion: (payload: InspectedFoodSuggestion) => void;
  onOpenMembersModal: () => void;
}

export function TripItineraryCanvas({
  tripId,
  trip,
  days,
  hydratedDays,
  selectedDayId,
  onSelectDayId,
  onActiveSectionChange,
  viewMode,
  collapsedDays,
  onToggleCollapseDay,
  onOpenTabletSidebar,
  onOpenDateRangeModal,
  sensors,
  onDragEnd,
  currentUserId,
  currentUserRole,
  members,
  votesByItemId,
  commentsByItemId,
  placesById,
  routeLegsByDayId,
  routeVehicle,
  onRouteVehicleChange,
  selectedItemId,
  availableDaysForMove,
  effectiveLat,
  effectiveLon,
  attachingSuggestionKey,
  onDeleteItem,
  onRemovePlaceFromItem,
  onEditCost,
  onEditTime,
  onOpenAddItem,
  onSelectItemFromTimeline,
  onOpenItemComments,
  onOpenPhotos,
  onMoveItemToDay,
  onAddItem,
  onPreviewPlace,
  onAttachPlaceToItem,
  onInspectSearchPlace,
  onQuickAddFoodSuggestion,
  onInspectFoodSuggestion,
  onOpenMembersModal,
}: TripItineraryCanvasProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isTickingRef = useRef(false);

  const handleScroll = () => {
    if (isTickingRef.current) return;
    isTickingRef.current = true;

    requestAnimationFrame(() => {
      isTickingRef.current = false;
      const container = scrollContainerRef.current;
      if (!container) return;

      const { scrollTop, scrollHeight, clientHeight } = container;
      if (scrollTop + clientHeight >= scrollHeight - 60) {
        onActiveSectionChange('budget');
        return;
      }

      const containerTop = container.getBoundingClientRect().top;
      const offsetThreshold = 140;

      const budgetEl = document.getElementById('budget-section');
      const itineraryEl = document.getElementById('itinerary-section');

      const budgetTop = budgetEl ? budgetEl.getBoundingClientRect().top - containerTop : Infinity;
      const itineraryTop = itineraryEl
        ? itineraryEl.getBoundingClientRect().top - containerTop
        : Infinity;

      if (budgetTop <= offsetThreshold) {
        onActiveSectionChange('budget');
      } else if (itineraryTop <= offsetThreshold) {
        onActiveSectionChange('itinerary');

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
          onSelectDayId(currentDayId);
        }
      } else {
        onActiveSectionChange('overview');
      }
    });
  };

  return (
    <section className="flex-1 lg:flex-none lg:w-[680px] xl:w-[740px] lg:shrink-0 bg-white flex flex-col h-full overflow-hidden">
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
          <RecommendedTemplates
            compact
            destination={trip?.destination}
            days={days.length}
            budget={trip?.estimatedBudget}
          />
        </div>

        {/* LỊCH TRÌNH CHI TIẾT (ITINERARY TIMELINE) */}
        <div className="space-y-6 pt-2 scroll-mt-4" id="itinerary-section">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenTabletSidebar}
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
                onClick={onOpenDateRangeModal}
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

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onDragEnd}
          >
            <div className="space-y-10">
              {hydratedDays.map((day, dayIndex) => (
                <TimelineDaySection
                  key={day.id}
                  day={day}
                  dayIndex={dayIndex}
                  isCollapsed={!!collapsedDays[day.id]}
                  viewMode={viewMode}
                  onToggleCollapse={() => onToggleCollapseDay(day.id)}
                  onDeleteItem={onDeleteItem}
                  onRemovePlaceFromItem={onRemovePlaceFromItem}
                  votesByItemId={votesByItemId}
                  currentUserRole={currentUserRole}
                  onEditCost={onEditCost}
                  onEditTime={(item) =>
                    onEditTime(
                      item,
                      day.id,
                      day.label || `Ngày ${day.dayNumber || dayIndex + 1}`,
                      dayIndex === hydratedDays.length - 1
                    )
                  }
                  onOpenAddItem={onOpenAddItem}
                  routeLegsByFromItemId={routeLegsByDayId[day.id]}
                  routeVehicle={routeVehicle}
                  onRouteVehicleChange={onRouteVehicleChange}
                  placesById={placesById}
                  selectedItemId={selectedItemId}
                  onSelectItem={(itemId) => onSelectItemFromTimeline(itemId, day.id)}
                  commentsByItemId={commentsByItemId}
                  onOpenItemComments={onOpenItemComments}
                  onOpenPhotos={onOpenPhotos}
                  availableDays={availableDaysForMove}
                  onMoveItemToDay={onMoveItemToDay}
                  onAddQuickItem={(dayId, title, startTime, endTime, category) => {
                    const catItem = category ? getCategoryById(category) : undefined;
                    const categoryLabel = catItem ? catItem.name : category;
                    onAddItem(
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
                  onPreviewPlace={onPreviewPlace}
                  onAttachPlaceToItem={onAttachPlaceToItem}
                  onInspectSearchPlace={onInspectSearchPlace}
                  destinationQuery={trip?.destination || ''}
                  latitude={effectiveLat}
                  longitude={effectiveLon}
                  tripId={tripId}
                  attachingSuggestionKey={attachingSuggestionKey}
                  onQuickAddFoodSuggestion={onQuickAddFoodSuggestion}
                  onInspectFoodSuggestion={onInspectFoodSuggestion}
                />
              ))}
            </div>
          </DndContext>

          <div className="border-t border-slate-200/80 my-8" />

          <TripBudgetSection
            tripId={tripId}
            estimatedBudget={trip?.estimatedBudget}
            collaborationVersion={trip?.collaborationVersion ?? 0}
            members={members}
            currentUserId={currentUserId}
            currentUserRole={currentUserRole}
            onOpenMembersModal={onOpenMembersModal}
          />
        </div>
      </div>
    </section>
  );
}
