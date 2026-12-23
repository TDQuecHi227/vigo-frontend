import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  Pencil,
  Trash2,
  Plus,
  X,
  Star,
  Clock,
  MapPin,
  Car,
  Bike,
  MessageCircle,
  GripVertical,
  ArrowRightLeft,
  Camera,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import type {
  FoodSuggestionItem,
  InspectedFoodSuggestion,
  ItineraryDay,
  ItineraryItemResponse,
  RouteLegResponse,
} from '../types/planner.types';
import type { CommentResponse, VoteResponse } from '../types/vote.types';
import type { TripRole } from '@/features/trip/types/trip.types';
import {
  formatDayDisplay,
  formatCostVND,
} from '../utils/formatters';
import {
  PlaceSearchDropdown,
  type SelectedPlaceData,
} from './PlaceSearchDropdown';
import { FoodSuggestionsStrip } from './FoodSuggestionsStrip';
import {
  ACTIVITY_CATEGORIES,
  getCategoryById,
  resolveActivityCategoryId,
} from '../constants/activityCategories';

interface TimelineDaySectionProps {
  day: ItineraryDay;
  dayIndex: number;
  isCollapsed: boolean;
  viewMode?: 'photo' | 'list';
  onToggleCollapse: () => void;
  onDeleteItem: (itemId: string) => void;
  onRemovePlaceFromItem?: (itemId: string) => void;
  votesByItemId?: Record<string, VoteResponse[]>;
  currentUserRole?: TripRole;
  onEditCost?: (item: ItineraryItemResponse) => void;
  onEditTime?: (item: ItineraryItemResponse) => void;
  onOpenAddItem: (dayId: string) => void;
  routeLegsByFromItemId?: Record<string, RouteLegResponse>;
  routeVehicle?: 'car' | 'bike';
  onRouteVehicleChange?: (vehicle: 'car' | 'bike') => void;
  placesById?: Record<string, ResolvedPlaceResponse>;
  selectedItemId?: string | null;
  onSelectItem?: (itemId: string) => void;
  commentsByItemId?: Record<string, CommentResponse[]>;
  onOpenItemComments?: (itemId: string) => void;
  onOpenPhotos?: (item: ItineraryItemResponse) => void;
  availableDays?: Array<{ id: string; label: string }>;
  onMoveItemToDay?: (item: ItineraryItemResponse, targetDayId: string) => void;
  onAddQuickItem?: (
    dayId: string,
    title: string,
    startTime: string,
    endTime: string,
    category?: string
  ) => void;
  onAttachPlaceToItem?: (itemId: string, place: SelectedPlaceData) => void;
  onInspectSearchPlace?: (item: ItineraryItemResponse, place: SelectedPlaceData) => void;
  onPreviewPlace?: (place: ResolvedPlaceResponse) => void;
  destinationQuery?: string;
  latitude?: number;
  longitude?: number;
  tripId?: string;
  attachingSuggestionKey?: string | null;
  onQuickAddFoodSuggestion?: (
    item: ItineraryItemResponse,
    suggestion: FoodSuggestionItem
  ) => void;
  onInspectFoodSuggestion?: (payload: InspectedFoodSuggestion) => void;
}

// Hours and Minutes for flexible time selection
const HOURS = Array.from({ length: 25 }, (_, i) => String(i).padStart(2, '0')); // 00 to 24
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')); // 00 to 59
const QUICK_MINUTES = ['00', '15', '30', '45'];

const parseTimeParts = (timeStr: string) => {
  const parts = (timeStr || '08:00').split(':');
  const h = String(Math.min(24, Math.max(0, parseInt(parts[0], 10) || 0))).padStart(2, '0');
  const m = String(Math.min(59, Math.max(0, parseInt(parts[1] || '0', 10) || 0))).padStart(2, '0');
  return { hour: h, minute: h === '24' ? '00' : m };
};

const normalizeTime = (val: string): string => {
  if (!val) return '08:00';
  const parts = val.split(':');
  let h = parseInt(parts[0], 10);
  if (isNaN(h)) h = 8;
  let m = parts[1] !== undefined ? parseInt(parts[1], 10) : 0;
  if (isNaN(m)) m = 0;

  if (h > 24) h = 24;
  if (h < 0) h = 0;
  if (h === 24) m = 0;
  if (m > 59) m = 59;
  if (m < 0) m = 0;

  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const formatPriceLevel = (level?: number | null): string | null => {
  if (typeof level !== 'number' || level < 1 || level > 4) return null;
  return '₫'.repeat(Math.round(level));
};

const formatOpeningHours = (openingHours: unknown): string | null => {
  if (!openingHours) return null;
  if (typeof openingHours === 'string') {
    return openingHours.trim() || null;
  }
  if (Array.isArray(openingHours)) {
    const first = openingHours.find((entry) => typeof entry === 'string' && entry.trim());
    return typeof first === 'string' ? first.trim() : null;
  }
  if (typeof openingHours === 'object') {
    const record = openingHours as Record<string, unknown>;
    const openNow = record.openNow ?? record.open_now;
    if (typeof openNow === 'boolean') {
      return openNow ? 'Đang mở cửa' : 'Đang đóng cửa';
    }
    const weekdayText = record.weekdayText ?? record.weekday_text;
    if (Array.isArray(weekdayText)) {
      const first = weekdayText.find((entry) => typeof entry === 'string' && entry.trim());
      if (typeof first === 'string') return first.trim();
    }
  }
  return null;
};

const formatLegDistance = (meters: number): string => {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
};

const formatLegDuration = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds <= 0) return '1 phút';
  const totalMinutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins} phút`;
  if (mins === 0) return `${hours} giờ`;
  return `${hours} giờ ${mins} phút`;
};

interface SortableTimelineItemProps {
  id: string;
  dayId: string;
  item: ItineraryItemResponse;
  disabled: boolean;
  children: (args: {
    dragHandleProps: React.HTMLAttributes<HTMLButtonElement>;
    isDragging: boolean;
  }) => React.ReactNode;
}

const SortableTimelineItem: React.FC<SortableTimelineItemProps> = ({
  id,
  dayId,
  item,
  disabled,
  children,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id,
    disabled,
    data: { type: 'item', dayId, item },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    position: 'relative',
    zIndex: isDragging ? 30 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style}>
      {children({
        dragHandleProps: { ...attributes, ...listeners },
        isDragging,
      })}
    </div>
  );
};

export const TimelineDaySection: React.FC<TimelineDaySectionProps> = ({
  day,
  dayIndex,
  isCollapsed,
  viewMode = 'photo',
  onToggleCollapse,
  onDeleteItem,
  onRemovePlaceFromItem,
  votesByItemId,
  currentUserRole,
  onEditCost,
  onEditTime,
  onOpenAddItem,
  routeLegsByFromItemId,
  routeVehicle = 'car',
  onRouteVehicleChange,
  placesById = {},
  selectedItemId,
  onSelectItem,
  commentsByItemId,
  onOpenItemComments,
  onOpenPhotos,
  availableDays,
  onMoveItemToDay,
  onAddQuickItem,
  onAttachPlaceToItem,
  onInspectSearchPlace,
  onPreviewPlace,
  destinationQuery,
  latitude,
  longitude,
  tripId,
  attachingSuggestionKey,
  onQuickAddFoodSuggestion,
  onInspectFoodSuggestion,
}) => {
  const [activeItemMenuId, setActiveItemMenuId] = useState<string | null>(null);
  const [isDayMenuOpen, setIsDayMenuOpen] = useState(false);
  const [openVehicleLegId, setOpenVehicleLegId] = useState<string | null>(null);

  // Sort items sequentially by startTime or order
  const sortedItems = [...(day.items || [])].sort((a, b) => {
    const orderDiff = (a.order ?? 0) - (b.order ?? 0);
    if (orderDiff !== 0) return orderDiff;
    if (a.startTime && b.startTime) {
      return a.startTime.localeCompare(b.startTime);
    }
    return 0;
  });

  const { setNodeRef: setDayDropRef, isOver: isDayDropOver } = useDroppable({
    id: `day-drop-${day.id}`,
    data: { type: 'day', dayId: day.id },
  });

  // Helper to calculate default end time (1.5h after start)
  const calculateDefaultEndTime = (start: string) => {
    const [h, m] = start.split(':').map(Number);
    let endH = (h || 8) + 1;
    let endM = (m || 0) + 30;
    if (endM >= 60) {
      endH += 1;
      endM -= 60;
    }
    if (endH >= 24) {
      return '24:00';
    }
    return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
  };

  // Inline Quick Add Bar States for this day
  const [quickTitle, setQuickTitle] = useState('');
  const [quickStart, setQuickStart] = useState('08:00');
  const [quickEnd, setQuickEnd] = useState('09:30');
  const [isTimeModalOpen, setIsTimeModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const selectedCategoryItem = useMemo(
    () => getCategoryById(selectedCategoryId),
    [selectedCategoryId]
  );

  const handleOpenCategoryModal = () => {
    setIsCategoryModalOpen(true);
  };

  const [tempStart, setTempStart] = useState('08:00');
  const [tempEnd, setTempEnd] = useState('09:30');
  const [isStartDropdownOpen, setIsStartDropdownOpen] = useState(false);
  const [isEndDropdownOpen, setIsEndDropdownOpen] = useState(false);
  const startDropdownRef = useRef<HTMLDivElement>(null);
  const endDropdownRef = useRef<HTMLDivElement>(null);
  const startHourListRef = useRef<HTMLDivElement>(null);
  const startMinuteListRef = useRef<HTMLDivElement>(null);
  const endHourListRef = useRef<HTMLDivElement>(null);
  const endMinuteListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleDropdownClickOutside = (e: MouseEvent) => {
      if (startDropdownRef.current && !startDropdownRef.current.contains(e.target as Node)) {
        setIsStartDropdownOpen(false);
      }
      if (endDropdownRef.current && !endDropdownRef.current.contains(e.target as Node)) {
        setIsEndDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleDropdownClickOutside);
    return () => document.removeEventListener('mousedown', handleDropdownClickOutside);
  }, []);

  // Auto-scroll dropdown to selected hour and minute when opened
  useEffect(() => {
    if (isStartDropdownOpen) {
      const timer = setTimeout(() => {
        if (startHourListRef.current) {
          const activeH = startHourListRef.current.querySelector<HTMLButtonElement>('[data-selected="true"]');
          if (activeH) activeH.scrollIntoView({ block: 'nearest' });
        }
        if (startMinuteListRef.current) {
          const activeM = startMinuteListRef.current.querySelector<HTMLButtonElement>('[data-selected="true"]');
          if (activeM) activeM.scrollIntoView({ block: 'nearest' });
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isStartDropdownOpen]);

  useEffect(() => {
    if (isEndDropdownOpen) {
      const timer = setTimeout(() => {
        if (endHourListRef.current) {
          const activeH = endHourListRef.current.querySelector<HTMLButtonElement>('[data-selected="true"]');
          if (activeH) activeH.scrollIntoView({ block: 'nearest' });
        }
        if (endMinuteListRef.current) {
          const activeM = endMinuteListRef.current.querySelector<HTMLButtonElement>('[data-selected="true"]');
          if (activeM) activeM.scrollIntoView({ block: 'nearest' });
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isEndDropdownOpen]);

  const handleOpenTimeModal = () => {
    setTempStart(formatTo24h(quickStart) || '08:00');
    setTempEnd(formatTo24h(quickEnd) || '09:30');
    setIsStartDropdownOpen(false);
    setIsEndDropdownOpen(false);
    setIsTimeModalOpen(true);
  };

  const handleSaveTime = () => {
    setQuickStart(normalizeTime(tempStart));
    setQuickEnd(normalizeTime(tempEnd));
    setIsTimeModalOpen(false);
  };

  const handleSelectStartHour = (hour: string) => {
    const { minute } = parseTimeParts(tempStart);
    const newMinute = hour === '24' ? '00' : minute;
    setTempStart(`${hour}:${newMinute}`);
  };

  const handleSelectStartMinute = (minute: string) => {
    let { hour } = parseTimeParts(tempStart);
    if (hour === '24') hour = '23';
    setTempStart(`${hour}:${minute}`);
  };

  const handleSelectEndHour = (hour: string) => {
    const { minute } = parseTimeParts(tempEnd);
    const newMinute = hour === '24' ? '00' : minute;
    setTempEnd(`${hour}:${newMinute}`);
  };

  const handleSelectEndMinute = (minute: string) => {
    let { hour } = parseTimeParts(tempEnd);
    if (hour === '24') hour = '23';
    setTempEnd(`${hour}:${minute}`);
  };

  // Format 12h or raw string into 24h format HH:mm (e.g. 1PM -> 13:00)
  const formatTo24h = (timeStr?: string) => {
    if (!timeStr) return '';
    const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!match) return timeStr;
    const hours = match[1];
    const minutes = match[2];
    const modifier = match[3];
    let h = parseInt(hours, 10);
    if (modifier) {
      if (modifier.toUpperCase() === 'PM' && h < 12) h += 12;
      if (modifier.toUpperCase() === 'AM' && h === 12) h = 0;
    }
    return `${String(h).padStart(2, '0')}:${minutes}`;
  };

  const lastItemEndTime =
    sortedItems.length > 0 ? sortedItems[sortedItems.length - 1]?.endTime : undefined;

  // Automatically update start time to match the end time of the last item in this day
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      if (lastItemEndTime) {
        setQuickStart(lastItemEndTime);
        setQuickEnd(calculateDefaultEndTime(lastItemEndTime));
      } else {
        setQuickStart('08:00');
        setQuickEnd('09:30');
      }
    });
    return () => {
      active = false;
    };
  }, [lastItemEndTime]);

  const canWriteItinerary =
    currentUserRole === 'ORGANIZER' || currentUserRole === 'MEMBER';
  const isCompact = viewMode === 'list';

  useEffect(() => {
    if (!isDayMenuOpen && activeItemMenuId === null) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-timeline-menu-container]')) {
        setIsDayMenuOpen(false);
        setActiveItemMenuId(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDayMenuOpen(false);
        setActiveItemMenuId(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDayMenuOpen, activeItemMenuId]);

  useEffect(() => {
    if (!selectedItemId || isCollapsed) return;
    if (!day.items?.some((it) => it.id === selectedItemId)) return;
    const el = document.getElementById(`timeline-item-${selectedItemId}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [selectedItemId, isCollapsed, day.items]);

  const handleQuickAddTitle = () => {
    if (!quickTitle.trim()) return;
    onAddQuickItem?.(
      day.id,
      quickTitle.trim(),
      quickStart,
      quickEnd,
      selectedCategoryId || undefined
    );
    setQuickTitle('');
    setSelectedCategoryId(null);
  };

  return (
    <div
      id={`day-${day.id}`}
      data-day-id={day.id}
      className="day-container space-y-4 scroll-mt-6 select-none"
    >
      {/* 1. Day Header Bar: Chevron + Title + Collapsed Summary + More Options */}
      <div className="flex items-start justify-between gap-2 py-1 group">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex min-w-0 flex-1 items-start gap-2.5 text-left cursor-pointer hover:opacity-85 transition-opacity"
        >
          <span className="mt-1 shrink-0">
            {isCollapsed ? (
              <ChevronRight className="h-5 w-5 text-slate-700 transition-transform" />
            ) : (
              <ChevronDown className="h-5 w-5 text-slate-700 transition-transform" />
            )}
          </span>

          <div className="min-w-0">
            <h3 className="text-[24px] font-bold text-slate-900 tracking-tight leading-snug">
              {day.label || formatDayDisplay(day.date, day.dayNumber || dayIndex + 1)}
            </h3>
            {isCollapsed && sortedItems.length > 0 && (
              <p className="mt-0.5 truncate text-base font-medium text-slate-500">
                {sortedItems
                  .map((item) => item.placeName?.trim() || item.title.trim())
                  .filter(Boolean)
                  .join(' • ')}
              </p>
            )}
          </div>
        </button>

        {canWriteItinerary && (
          <div className="relative" data-timeline-menu-container>
            <button
              type="button"
              onClick={() => setIsDayMenuOpen(!isDayMenuOpen)}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              title="Tùy chọn ngày"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {isDayMenuOpen && (
              <div
                className="absolute right-0 top-7 z-30 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1 text-xs text-slate-700 animate-in fade-in zoom-in-95 duration-150"
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsDayMenuOpen(false);
                    onOpenAddItem(day.id);
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-secondary-soft hover:text-ink-primary flex items-center gap-2 font-medium cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-ink-primary" />
                  <span>Thêm hoạt động chi tiết</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Timeline Body (when not collapsed) */}
      {!isCollapsed && (
        <div
          ref={setDayDropRef}
          className={`pt-1 rounded-2xl transition-colors ${isDayDropOver ? 'bg-surface/70 ring-2 ring-secondary ring-inset p-2 -mx-2' : ''
            }`}
        >
          {/* Continuous Timeline Rail with Teal/Cyan Bullets */}
          <div className={`relative pl-7 ${isCompact ? 'space-y-3' : 'space-y-5'}`}>
            {/* Vertical line rail */}
            <div className="absolute left-[13px] top-2 bottom-5 w-[2px] bg-slate-200" />

            {/* List of existing activities in this day */}
            <SortableContext
              items={sortedItems.map((i) => i.id)}
              strategy={verticalListSortingStrategy}
            >
              {sortedItems.map((item, itemIdx) => {
                const hasPlace = Boolean(
                  item.placeId ||
                  (item.address && item.address.trim()) ||
                  (item.imageUrl && item.imageUrl.trim())
                );
                const previousPlaceId =
                  sortedItems
                    .slice(0, itemIdx)
                    .reverse()
                    .find((prev) => Boolean(prev.placeId))?.placeId || '';
                const isFoodCategory = resolveActivityCategoryId(item.category) === 'FOOD';
                const itemVotes = votesByItemId?.[item.id] || [];
                const pendingVote = itemVotes.find((v) => v.resolutionState === 'PENDING');
                const isPendingClosed = pendingVote?.status === 'CLOSED';
                const canWritePlace = canWriteItinerary;
                const isSelected = selectedItemId === item.id;
                const leg = routeLegsByFromItemId?.[item.id];
                const priceText = formatPriceLevel(item.priceLevel);
                const hoursText = formatOpeningHours(item.openingHours);
                const hasRating = typeof item.rating === 'number' && item.rating > 0;
                const otherDays = (availableDays || []).filter((d) => d.id !== day.id);

                return (
                  <SortableTimelineItem
                    key={item.id}
                    id={item.id}
                    dayId={day.id}
                    item={item}
                    disabled={!canWriteItinerary}
                  >
                    {({ dragHandleProps }) => (
                      <div
                        id={`timeline-item-${item.id}`}
                        className="relative group/timeline-item"
                      >
                        {/* Teal/Cyan bullet point centered on the line */}
                        <div
                          className={`absolute -left-[21px] top-1 w-3.5 h-3.5 rounded-full ring-4 ring-white shrink-0 z-10 shadow-sm transition-colors ${isSelected ? 'bg-primary' : 'bg-secondary'
                            }`}
                          title={item.startTime || 'Mốc giờ'}
                        />

                        {/* Header: DragHandle + Time • Title ... More */}
                        <div className={`flex items-center justify-between ${isCompact ? 'mb-1.5' : 'mb-2'}`}>
                          <div className="flex min-w-0 flex-1 items-center gap-2 flex-wrap">
                            {canWritePlace && (
                              <button
                                type="button"
                                {...dragHandleProps}
                                className="p-0.5 -ml-1 text-slate-300 hover:text-slate-600 cursor-grab active:cursor-grabbing rounded transition-colors touch-none"
                                title="Kéo để sắp xếp thứ tự hoặc chuyển sang ngày khác"
                                aria-label="Kéo sắp xếp hoạt động"
                              >
                                <GripVertical className="h-4 w-4" />
                              </button>
                            )}
                            {canWritePlace ? (
                              <button
                                type="button"
                                onClick={() => onEditTime?.(item)}
                                className="font-bold text-slate-900 hover:text-slate-600 text-base cursor-pointer transition-colors"
                                title="Nhấn để chỉnh sửa hoạt động"
                              >
                                {item.startTime || '08:00'} – {item.endTime || '09:30'}
                              </button>
                            ) : (
                              <span className="font-bold text-slate-900 text-base">
                                {item.startTime || '08:00'} – {item.endTime || '09:30'}
                              </span>
                            )}
                            <span className="text-slate-300">•</span>
                            <span className="min-w-0 max-w-full break-words text-slate-700 font-medium text-base">
                              {item.title}
                            </span>
                            {item.flexible && (
                              <span
                                className="text-[11px] font-semibold text-secondary-hover bg-indigo-50 border border-indigo-200/70 px-2 py-0.5 rounded-full"
                                title="Hoạt động linh hoạt, cho phép trùng khung giờ"
                              >
                                Linh hoạt
                              </span>
                            )}
                            {pendingVote && (
                              <span className="text-[11px] font-semibold text-secondary-hover bg-secondary-soft border border-secondary px-2 py-0.5 rounded-full">
                                {hasPlace
                                  ? 'Đang bình chọn đổi địa điểm'
                                  : isPendingClosed
                                    ? `Chờ chốt (${pendingVote.options.length} địa điểm)`
                                    : `Đang bình chọn • ${pendingVote.options.length} địa điểm • ${pendingVote.totalBallots} phiếu`}
                              </span>
                            )}
                            {onOpenItemComments && (
                              <button
                                type="button"
                                onClick={() => onOpenItemComments(item.id)}
                                className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border transition-colors cursor-pointer ${(commentsByItemId?.[item.id]?.length || 0) > 0
                                  ? 'text-slate-700 bg-slate-100 hover:bg-secondary-soft hover:text-ink-primary border-slate-200/80'
                                  : 'text-slate-400 bg-white hover:bg-slate-50 hover:text-slate-700 border-slate-200/60'
                                  }`}
                                title="Xem & gửi bình luận cho hoạt động này"
                              >
                                <MessageCircle className="h-3 w-3" />
                                {(commentsByItemId?.[item.id]?.length || 0) > 0 && (
                                  <span>{commentsByItemId![item.id].length}</span>
                                )}
                              </button>
                            )}
                            {onOpenPhotos && (
                              <button
                                type="button"
                                onClick={() => onOpenPhotos(item)}
                                aria-label={`Xem album ảnh của ${item.title}`}
                                className="inline-flex h-7 items-center gap-1 rounded-full border border-border-default bg-white px-2.5 text-[11px] font-semibold text-ink-primary hover:bg-surface transition-colors cursor-pointer"
                              >
                                <Camera size={12} />
                                Ảnh
                              </button>
                            )}
                          </div>

                          {canWritePlace && (
                            <div className="relative" data-timeline-menu-container>
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveItemMenuId(activeItemMenuId === item.id ? null : item.id)
                                }
                                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
                                title="Tùy chọn hoạt động"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </button>

                              {activeItemMenuId === item.id && (
                                <div
                                  className="absolute right-0 top-6 z-20 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1 text-xs text-slate-700 animate-in fade-in duration-100"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveItemMenuId(null);
                                      onEditTime?.(item);
                                    }}
                                    className="w-full text-left px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                                  >
                                    <Pencil className="h-3.5 w-3.5 text-slate-400" />
                                    <span>Chỉnh sửa</span>
                                  </button>
                                  {onMoveItemToDay && otherDays.length > 0 && (
                                    <div className="border-t border-slate-100 my-1 pt-1">
                                      <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                                        <ArrowRightLeft className="h-3 w-3" />
                                        <span>Chuyển sang ngày</span>
                                      </div>
                                      <div className="max-h-36 overflow-y-auto">
                                        {otherDays.map((target) => (
                                          <button
                                            key={target.id}
                                            type="button"
                                            onClick={() => {
                                              setActiveItemMenuId(null);
                                              onMoveItemToDay(item, target.id);
                                            }}
                                            className="w-full text-left px-3 py-1.5 hover:bg-secondary-soft hover:text-ink-primary truncate cursor-pointer text-sm"
                                          >
                                            {target.label}
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveItemMenuId(null);
                                      onDeleteItem(item.id);
                                    }}
                                    className="w-full text-left px-3 py-1.5 hover:bg-red-50 text-red-600 flex items-center gap-2 cursor-pointer border-t border-slate-100 mt-1 pt-1.5"
                                  >
                                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                                    <span>Xóa hoạt động</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* If has confirmed place: Render Activity Card */}
                        {hasPlace ? (
                          isCompact ? (
                            <div
                              role={item.placeId ? 'button' : undefined}
                              tabIndex={item.placeId ? 0 : undefined}
                              onClick={() => item.placeId && onSelectItem?.(item.id)}
                              onKeyDown={(e) => {
                                if (item.placeId && (e.key === 'Enter' || e.key === ' ')) {
                                  e.preventDefault();
                                  onSelectItem?.(item.id);
                                }
                              }}
                              className={`px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2 transition-all ${item.placeId ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary' : ''
                                } ${isSelected
                                  ? 'bg-surface/80 ring-2 ring-primary/60'
                                  : 'bg-surface hover:bg-slate-200/70'
                                }`}
                            >
                              <h4 className="text-base font-semibold text-slate-900 leading-snug truncate">
                                {item.placeName || item.title}
                              </h4>
                              <div className="flex items-center gap-2 shrink-0">
                                {item.costVND && item.costVND > 0 ? (
                                  canWritePlace ? (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onEditCost?.(item);
                                      }}
                                      className="inline-flex items-center text-[11px] font-semibold text-secondary hover:text-blue-700 transition-colors cursor-pointer"
                                      title="Bấm để sửa chi phí"
                                    >
                                      {formatCostVND(item.costVND)}
                                    </button>
                                  ) : (
                                    <span className="inline-flex items-center text-[11px] font-semibold text-secondary">
                                      {formatCostVND(item.costVND)}
                                    </span>
                                  )
                                ) : canWritePlace ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onEditCost?.(item);
                                    }}
                                    className="inline-flex items-center text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-white/80 hover:bg-white border border-slate-200/80 px-2.5 py-0.5 rounded-lg transition-colors cursor-pointer"
                                  >
                                    + Thêm chi phí
                                  </button>
                                ) : null}
                                {hasRating && (
                                  <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600">
                                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                    {item.rating!.toFixed(1)}
                                  </span>
                                )}
                                {item.placeId && (
                                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                )}
                              </div>
                            </div>
                          ) : (
                            <div
                              className={`rounded-2xl p-4 space-y-3 transition-all ${isSelected
                                ? 'bg-surface/70 ring-2 ring-primary/60'
                                : 'bg-surface'
                                }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 flex-1 space-y-1.5">
                                  <h4
                                    onClick={() => item.placeId && onSelectItem?.(item.id)}
                                    className={`text-base font-bold text-slate-900 leading-snug transition-colors ${item.placeId ? 'hover:text-ink-primary cursor-pointer' : ''
                                      }`}
                                  >
                                    {item.placeName || item.title}
                                  </h4>

                                  {(hasRating || priceText || hoursText) && (
                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                      {hasRating && (
                                        <span className="inline-flex items-center gap-0.5 font-bold text-amber-700 bg-amber-50 border border-amber-200/70 px-1.5 py-0.5 rounded-md">
                                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                          {item.rating!.toFixed(1)}
                                        </span>
                                      )}
                                      {priceText && (
                                        <span className="font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 rounded-md">
                                          {priceText}
                                        </span>
                                      )}
                                      {hoursText && (
                                        <span className="inline-flex items-center gap-1 font-medium text-slate-600 bg-white/80 border border-slate-200/70 px-1.5 py-0.5 rounded-md truncate max-w-[200px]">
                                          <Clock className="h-3 w-3 text-slate-400 shrink-0" />
                                          <span className="truncate">{hoursText}</span>
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  {item.placeId && !item.address && !item.imageUrl ? (
                                    <p className="text-xs text-slate-400 italic">
                                      Đang tải thông tin địa điểm...
                                    </p>
                                  ) : (
                                    (item.address || item.note) && (
                                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                                        {item.address && item.note
                                          ? `${item.address} • ${item.note}`
                                          : item.address || item.note}
                                      </p>
                                    )
                                  )}
                                </div>

                                {/* Thumbnail preview */}
                                {item.imageUrl ? (
                                  <div
                                    onClick={() => item.placeId && onSelectItem?.(item.id)}
                                    className={`w-24 h-16 sm:w-28 sm:h-20 rounded-xl overflow-hidden shrink-0 border border-slate-100 bg-slate-100 shadow-sm ${item.placeId ? 'cursor-pointer' : ''
                                      }`}
                                  >
                                    <img
                                      src={item.imageUrl}
                                      alt={item.title}
                                      className="w-full h-full object-cover group-hover/timeline-item:scale-105 transition-transform duration-300"
                                      loading="lazy"
                                    />
                                  </div>
                                ) : null}
                              </div>

                              {/* Card Footer: Cost & Action */}
                              <div className="flex items-center justify-between pt-2.5 border-t border-slate-100/90 text-xs">
                                <div>
                                  {item.costVND && item.costVND > 0 ? (
                                    canWritePlace ? (
                                      <button
                                        type="button"
                                        onClick={() => onEditCost?.(item)}
                                        className="inline-flex items-center text-xs font-semibold text-secondary hover:text-blue-700 transition-colors cursor-pointer"
                                        title="Bấm để sửa chi phí"
                                      >
                                        {formatCostVND(item.costVND)}
                                      </button>
                                    ) : (
                                      <span className="inline-flex items-center text-xs font-semibold text-secondary">
                                        {formatCostVND(item.costVND)}
                                      </span>
                                    )
                                  ) : canWritePlace ? (
                                    <button
                                      type="button"
                                      onClick={() => onEditCost?.(item)}
                                      className="inline-flex items-center text-xs font-medium text-slate-500 hover:text-slate-900 bg-slate-100/80 px-3 py-1 rounded-xl transition-colors cursor-pointer"
                                    >
                                      + Thêm chi phí
                                    </button>
                                  ) : null}
                                </div>

                                <div className="flex items-center gap-3">
                                  {item.placeId && onSelectItem && (
                                    <button
                                      type="button"
                                      onClick={() => onSelectItem(item.id)}
                                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-ink-primary cursor-pointer transition-colors"
                                      title="Xem trên bản đồ"
                                    >
                                      <MapPin className="h-3.5 w-3.5" />
                                      <span>Bản đồ</span>
                                    </button>
                                  )}
                                  {canWritePlace && (!item.placeId || !pendingVote) && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (onRemovePlaceFromItem) {
                                          onRemovePlaceFromItem(item.id);
                                        } else {
                                          onDeleteItem(item.id);
                                        }
                                      }}
                                      className="text-xs font-medium text-slate-400 hover:text-red-500 cursor-pointer transition-colors"
                                      title="Xóa địa điểm khỏi hoạt động để bình chọn địa điểm mới"
                                    >
                                      Xóa
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          )
                        ) : isPendingClosed ? (
                          <div className="p-3 rounded-2xl border border-dashed border-amber-200 bg-amber-50/40 flex items-center justify-between gap-2 text-xs text-amber-800">
                            <span>
                              Cuộc bình chọn đã đóng nhận địa điểm mới. Vui lòng chốt kết quả ở cột Thảo luận bên phải.
                            </span>
                          </div>
                        ) : canWritePlace ? (
                          /* If NO place yet: Render Place Search Bar to put into vote or select */
                          <div className="pt-1 rounded-2xl transition-all">
                            <PlaceSearchDropdown
                              itemId={item.id}
                              dayLabel={day.label}
                              startTime={item.startTime}
                              endTime={item.endTime}
                              slotTitle={item.title}
                              destinationQuery={destinationQuery}
                              category={item.category}
                              latitude={latitude}
                              longitude={longitude}
                              onPreviewPlace={onPreviewPlace}
                              placeholder={`Tìm & đề xuất địa điểm vào bình chọn cho "${item.title}"...`}
                              onSelectPlace={(place) => {
                                if (onInspectSearchPlace) {
                                  onInspectSearchPlace(item, place);
                                } else {
                                  onAttachPlaceToItem?.(item.id, place);
                                }
                              }}
                              onDeleteSlot={() => onDeleteItem(item.id)}
                            />
                            {tripId && isFoodCategory && onQuickAddFoodSuggestion && (
                              <FoodSuggestionsStrip
                                tripId={tripId}
                                item={item}
                                anchorSignature={previousPlaceId}
                                attachingKey={attachingSuggestionKey}
                                onQuickAdd={onQuickAddFoodSuggestion}
                                onInspect={onInspectFoodSuggestion}
                              />
                            )}
                          </div>
                        ) : (
                          <div className="px-3 py-2.5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                            Chưa có địa điểm được chốt cho hoạt động này.
                          </div>
                        )}

                        {/* Travel leg row (Wanderlog style with vehicle dropdown & directions link) */}
                        {leg && (() => {
                          const fromPlace = item.placeId ? placesById[item.placeId] : undefined;
                          const toItem = sortedItems.find((candidate) => candidate.id === leg.toItemId);
                          const toPlace = toItem?.placeId ? placesById[toItem.placeId] : undefined;
                          const hasLegCoords =
                            fromPlace?.latitude != null &&
                            fromPlace?.longitude != null &&
                            toPlace?.latitude != null &&
                            toPlace?.longitude != null;
                          const directionsHref = hasLegCoords
                            ? `https://www.google.com/maps/dir/?${new URLSearchParams({
                              api: '1',
                              origin: `${fromPlace!.latitude},${fromPlace!.longitude}`,
                              destination: `${toPlace!.latitude},${toPlace!.longitude}`,
                              travelmode: routeVehicle === 'bike' ? 'two-wheeler' : 'driving',
                            }).toString()}`
                            : undefined;
                          const isVehicleMenuOpen = openVehicleLegId === leg.fromItemId;

                          return (
                            <div className="relative mt-2.5 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenVehicleLegId((prev) =>
                                      prev === leg.fromItemId ? null : leg.fromItemId
                                    )
                                  }
                                  aria-haspopup="menu"
                                  aria-expanded={isVehicleMenuOpen}
                                  className="inline-flex items-center gap-1.5 rounded-lg py-0.5 pr-1 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                                  title="Chọn phương tiện di chuyển"
                                >
                                  {routeVehicle === 'bike' ? (
                                    <Bike className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                                  ) : (
                                    <Car className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                                  )}
                                  <span className="tabular-nums">
                                    {formatLegDuration(leg.durationSeconds)} · {formatLegDistance(leg.distanceMeters).replace('.', ',')}
                                  </span>
                                  <ChevronDown className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                                </button>

                                {isVehicleMenuOpen && (
                                  <div
                                    role="menu"
                                    className="absolute left-0 top-full z-30 mt-1 w-36 rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
                                  >
                                    <button
                                      type="button"
                                      role="menuitemradio"
                                      aria-checked={routeVehicle === 'car'}
                                      onClick={() => {
                                        onRouteVehicleChange?.('car');
                                        setOpenVehicleLegId(null);
                                      }}
                                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors cursor-pointer ${routeVehicle === 'car'
                                        ? 'bg-slate-100 font-semibold text-slate-900'
                                        : 'text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                      <Car className="h-4 w-4 shrink-0" aria-hidden="true" />
                                      <span>Ô tô</span>
                                    </button>
                                    <button
                                      type="button"
                                      role="menuitemradio"
                                      aria-checked={routeVehicle === 'bike'}
                                      onClick={() => {
                                        onRouteVehicleChange?.('bike');
                                        setOpenVehicleLegId(null);
                                      }}
                                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors cursor-pointer ${routeVehicle === 'bike'
                                        ? 'bg-slate-100 font-semibold text-slate-900'
                                        : 'text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                      <Bike className="h-4 w-4 shrink-0" aria-hidden="true" />
                                      <span>Xe máy</span>
                                    </button>
                                  </div>
                                )}
                              </div>

                              {directionsHref && (
                                <a
                                  href={directionsHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-medium text-slate-600 hover:text-slate-900 hover:underline transition-colors"
                                >
                                  Chỉ đường
                                </a>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </SortableTimelineItem>
                );
              })}
            </SortableContext>

            {/* Inline Add Activity Section at the end of this day (Default: Add activity without location) */}
            {canWriteItinerary && (
              <div className="relative group/add-item pt-1">
                {/* Timeline outline node on the vertical line */}
                <div
                  className="absolute -left-[21px] top-3.5 w-3.5 h-3.5 rounded-full border-2 border-[#5bbdc3] bg-white ring-4 ring-white shrink-0 z-10 flex items-center justify-center shadow-sm"
                  title="Thêm hoạt động mới vào ngày này"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-secondary" />
                </div>

                {/* Inline input bar: Time + Title input + Category + Add Button */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:border-slate-300 transition-colors">
                  {/* 1. Time display button (No clock icon, 24h format, click opens centered Modal) */}
                  <button
                    type="button"
                    onClick={handleOpenTimeModal}
                    className="flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 shadow-sm shrink-0 cursor-pointer text-xs font-bold text-slate-800 transition-colors hover:border-slate-300 active:scale-98"
                    title="Nhấn để chỉnh sửa thời gian"
                  >
                    <span>{formatTo24h(quickStart)}</span>
                    <span className="text-slate-400 font-normal">–</span>
                    <span>{formatTo24h(quickEnd)}</span>
                  </button>

                  {/* 2. Title input */}
                  <div className="flex-1 flex items-center bg-white border border-slate-200/90 rounded-xl px-3 py-2 shadow-sm focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition-all">
                    <input
                      type="text"
                      placeholder="Thêm hoạt động (VD: Ăn sáng, Nghỉ trưa, Họp đoàn)..."
                      value={quickTitle}
                      onChange={(e) => setQuickTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleQuickAddTitle();
                      }}
                      className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>

                  {/* 3. Category Selector Button (Placed between Title and Add Button) */}
                  {selectedCategoryItem ? (
                    <button
                      type="button"
                      onClick={handleOpenCategoryModal}
                      className="flex items-center gap-1.5 bg-secondary-soft hover:bg-secondary-soft/80 border border-secondary/90 rounded-xl px-3 py-2 shadow-sm shrink-0 cursor-pointer text-xs font-bold text-secondary-hover transition-colors active:scale-98 group/cat"
                      title={`Danh mục: ${selectedCategoryItem.name}. Nhấn để đổi.`}
                    >
                      <span>{selectedCategoryItem.name}</span>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCategoryId(null);
                        }}
                        className="p-0.5 rounded-full hover:bg-secondary/50 text-orange-400 hover:text-secondary-hover transition-colors ml-0.5"
                        title="Bỏ chọn danh mục"
                      >
                        <X className="h-3 w-3" />
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleOpenCategoryModal}
                      className="flex items-center justify-center bg-white hover:bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 shadow-sm shrink-0 cursor-pointer text-xs font-semibold text-slate-700 hover:border-slate-300 transition-colors active:scale-98"
                      title="Chọn danh mục hoạt động"
                    >
                      <span>Danh mục</span>
                    </button>
                  )}

                  {/* 4. Add button */}
                  <button
                    type="button"
                    onClick={handleQuickAddTitle}
                    disabled={!quickTitle.trim()}
                    className="bg-primary hover:bg-primary-hover disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold px-4 py-2 rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1 shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Thêm</span>
                  </button>
                </div>
              </div>
            )}

            {/* 1. Modal Chỉnh Sửa Thời Gian (Dropdown chọn giờ 01:00 đến 24:00) */}
            <Modal
              isOpen={isTimeModalOpen}
              onClose={() => setIsTimeModalOpen(false)}
              maxWidth="sm"
              className="p-6 !overflow-visible"
              showCloseButton={false}
            >
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3.5">
                  {/* Giờ bắt đầu dropdown */}
                  <div className="space-y-1 relative" ref={startDropdownRef}>
                    <label className="text-xs font-bold text-slate-800">
                      Giờ bắt đầu <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsStartDropdownOpen((prev) => !prev);
                        setIsEndDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between text-sm font-bold text-slate-800 pl-3.5 pr-2.5 py-2.5 rounded-xl border bg-white transition-colors cursor-pointer select-none ${isStartDropdownOpen
                        ? 'border-slate-500 ring-2 ring-slate-400/20'
                        : 'border-slate-200 hover:border-slate-300'
                        }`}
                      title="Chọn giờ & phút"
                    >
                      <span>{tempStart || '08:00'}</span>
                      <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${isStartDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {isStartDropdownOpen && (
                      <div
                        onMouseDown={(e) => e.preventDefault()}
                        className="absolute left-0 top-full mt-1.5 z-50 bg-white border border-slate-200/90 rounded-2xl shadow-xl p-2.5 w-[220px] animate-in fade-in duration-100"
                      >
                        {/* Quick minutes */}
                        <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Chọn nhanh</span>
                          <div className="flex gap-1">
                            {QUICK_MINUTES.map((qm) => (
                              <button
                                key={qm}
                                type="button"
                                onClick={() => handleSelectStartMinute(qm)}
                                className={`px-1.5 py-0.5 rounded text-[11px] font-bold transition-colors cursor-pointer ${parseTimeParts(tempStart).minute === qm
                                  ? 'bg-slate-700 text-white'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900'
                                  }`}
                              >
                                :{qm}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1 pb-1 mb-1 text-[11px] font-bold text-slate-400 text-center uppercase tracking-wider">
                          <div>Giờ</div>
                          <div>Phút</div>
                        </div>

                        <div className="grid grid-cols-2 gap-1">
                          {/* Hours Column */}
                          <div ref={startHourListRef} className="max-h-48 overflow-y-auto no-scrollbar space-y-0.5 pr-0.5">
                            {HOURS.map((h) => {
                              const isSelected = parseTimeParts(tempStart).hour === h;
                              return (
                                <button
                                  key={h}
                                  type="button"
                                  data-selected={isSelected}
                                  onClick={() => handleSelectStartHour(h)}
                                  className={`w-full text-center py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${isSelected
                                    ? 'bg-slate-700 text-white font-bold'
                                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                    }`}
                                >
                                  {h}
                                </button>
                              );
                            })}
                          </div>

                          {/* Minutes Column */}
                          <div ref={startMinuteListRef} className="max-h-48 overflow-y-auto no-scrollbar space-y-0.5 pr-0.5 border-l border-slate-100 pl-1">
                            {MINUTES.map((m) => {
                              const isSelected = parseTimeParts(tempStart).minute === m;
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  data-selected={isSelected}
                                  onClick={() => handleSelectStartMinute(m)}
                                  className={`w-full text-center py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${isSelected
                                    ? 'bg-slate-700 text-white font-bold'
                                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                    }`}
                                >
                                  {m}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Giờ kết thúc dropdown */}
                  <div className="space-y-1 relative" ref={endDropdownRef}>
                    <label className="text-xs font-bold text-slate-800">
                      Giờ kết thúc <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEndDropdownOpen((prev) => !prev);
                        setIsStartDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between text-sm font-bold text-slate-800 pl-3.5 pr-2.5 py-2.5 rounded-xl border bg-white transition-colors cursor-pointer select-none ${isEndDropdownOpen
                        ? 'border-slate-500 ring-2 ring-slate-400/20'
                        : 'border-slate-200 hover:border-slate-300'
                        }`}
                      title="Chọn giờ & phút"
                    >
                      <span>{tempEnd || '09:30'}</span>
                      <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${isEndDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {isEndDropdownOpen && (
                      <div
                        onMouseDown={(e) => e.preventDefault()}
                        className="absolute right-0 top-full mt-1.5 z-50 bg-white border border-slate-200/90 rounded-2xl shadow-xl p-2.5 w-[220px] animate-in fade-in duration-100"
                      >
                        {/* Quick minutes */}
                        <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Chọn nhanh</span>
                          <div className="flex gap-1">
                            {QUICK_MINUTES.map((qm) => (
                              <button
                                key={qm}
                                type="button"
                                onClick={() => handleSelectEndMinute(qm)}
                                className={`px-1.5 py-0.5 rounded text-[11px] font-bold transition-colors cursor-pointer ${parseTimeParts(tempEnd).minute === qm
                                  ? 'bg-slate-700 text-white'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900'
                                  }`}
                              >
                                :{qm}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1 pb-1 mb-1 text-[11px] font-bold text-slate-400 text-center uppercase tracking-wider">
                          <div>Giờ</div>
                          <div>Phút</div>
                        </div>

                        <div className="grid grid-cols-2 gap-1">
                          {/* Hours Column */}
                          <div ref={endHourListRef} className="max-h-48 overflow-y-auto no-scrollbar space-y-0.5 pr-0.5">
                            {HOURS.map((h) => {
                              const isSelected = parseTimeParts(tempEnd).hour === h;
                              return (
                                <button
                                  key={h}
                                  type="button"
                                  data-selected={isSelected}
                                  onClick={() => handleSelectEndHour(h)}
                                  className={`w-full text-center py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${isSelected
                                    ? 'bg-slate-700 text-white font-bold'
                                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                    }`}
                                >
                                  {h}
                                </button>
                              );
                            })}
                          </div>

                          {/* Minutes Column */}
                          <div ref={endMinuteListRef} className="max-h-48 overflow-y-auto no-scrollbar space-y-0.5 pr-0.5 border-l border-slate-100 pl-1">
                            {MINUTES.map((m) => {
                              const isSelected = parseTimeParts(tempEnd).minute === m;
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  data-selected={isSelected}
                                  onClick={() => handleSelectEndMinute(m)}
                                  className={`w-full text-center py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${isSelected
                                    ? 'bg-slate-700 text-white font-bold'
                                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                    }`}
                                >
                                  {m}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsTimeModalOpen(false)}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-800 px-4 py-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveTime}
                    className="text-xs font-bold bg-[#111827] hover:bg-black text-white px-5 py-2.5 rounded-xl shadow-sm transition-colors cursor-pointer"
                  >
                    Lưu thời gian
                  </button>
                </div>
              </div>
            </Modal>

            {/* 2. Modal Chọn Danh Mục Hoạt Động (Wanderlog compact grid) */}
            <Modal
              isOpen={isCategoryModalOpen}
              onClose={() => setIsCategoryModalOpen(false)}
              maxWidth="md"
              className="sm:max-w-[540px]"
              title={
                <span className="block w-full text-center text-xl font-bold text-slate-900 pl-10">
                  Chọn danh mục
                </span>
              }
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {ACTIVITY_CATEGORIES.map((cat) => {
                  const isSelected = selectedCategoryId === cat.id;
                  const IconComponent = cat.icon;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategoryId((prev) => (prev === cat.id ? null : cat.id));
                        setIsCategoryModalOpen(false);
                      }}
                      className={`flex flex-col items-center justify-center gap-1.5 rounded-xl px-2.5 py-4 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                        isSelected
                          ? 'bg-slate-200 text-slate-900 ring-2 ring-slate-900'
                          : 'bg-[#F4F5F7] text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                      }`}
                    >
                      <IconComponent className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span className="text-xs font-medium leading-tight">
                        {cat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Modal>
          </div>
        </div>
      )}
    </div>
  );
};
