import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  RotateCw,
  Star,
} from 'lucide-react';
import { useFoodSuggestions } from '../hooks/useFoodSuggestions';
import type {
  FoodSuggestionItem,
  InspectedFoodSuggestion,
  ItineraryItemResponse,
} from '../types/planner.types';
import { getCategoryImage, getFoodSuggestionKey } from '../utils/placeHelpers';

interface FoodSuggestionsStripProps {
  tripId: string;
  item: ItineraryItemResponse;
  anchorSignature?: string;
  attachingKey?: string | null;
  onQuickAdd: (item: ItineraryItemResponse, suggestion: FoodSuggestionItem) => void;
  onInspect?: (payload: InspectedFoodSuggestion) => void;
}

function formatSuggestionDistance(meters?: number | null): string | null {
  if (typeof meters !== 'number' || !Number.isFinite(meters) || meters < 0) {
    return null;
  }
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

export const FoodSuggestionsStrip: React.FC<FoodSuggestionsStripProps> = ({
  tripId,
  item,
  anchorSignature,
  attachingKey,
  onQuickAdd,
  onInspect,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data, isLoading, isError, refetch } = useFoodSuggestions({
    tripId,
    itemId: item.id,
    startTime: item.startTime,
    anchorSignature,
    enabled: Boolean(tripId && item.id),
  });

  const suggestions = data?.suggestions ?? [];
  const fallbackFoodImage = getCategoryImage(['food']);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    if (!isExpanded) return;
    updateScrollState();
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => updateScrollState());
    observer.observe(el);
    return () => observer.disconnect();
  }, [isExpanded, suggestions.length, updateScrollState]);

  const handleScrollBy = (delta: number) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="mt-2.5 space-y-2">
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        className="flex items-center gap-2 text-left cursor-pointer group/suggest-toggle"
      >
        <span className="w-6 h-6 rounded-full bg-slate-100 group-hover/suggest-toggle:bg-slate-200/80 text-slate-600 flex items-center justify-center shrink-0 transition-colors">
          {isExpanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
        </span>
        <span className="text-[13px] font-bold text-slate-700">
          Địa điểm được đề xuất
        </span>
      </button>

      {isExpanded && (
        <div>
          {isLoading ? (
            <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar py-1">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="shrink-0 w-[240px] sm:w-[254px] h-[76px] rounded-xl border border-dashed border-slate-200 bg-slate-50 animate-pulse"
                />
              ))}
            </div>
          ) : isError ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/80 px-3 py-2.5 text-xs text-slate-600">
              <span>Không thể tải danh sách quán ăn đề xuất lúc này.</span>
              <button
                type="button"
                onClick={() => void refetch()}
                className="inline-flex items-center gap-1 font-semibold text-deep-teal hover:text-deep-teal-hover cursor-pointer shrink-0"
              >
                <RotateCw className="h-3 w-3" />
                <span>Thử lại</span>
              </button>
            </div>
          ) : suggestions.length === 0 ? (
            <p className="text-xs text-slate-500 py-1.5 px-1">
              Chưa có quán ăn đề xuất cho khu vực này. Bạn có thể tìm trực tiếp ở ô phía trên.
            </p>
          ) : (
            <div className="relative">
              <div
                ref={scrollRef}
                onScroll={updateScrollState}
                className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar py-1 pr-9 scroll-smooth"
              >
                {suggestions.map((suggestion) => {
                  const cardKey = getFoodSuggestionKey(item.id, suggestion);
                  const isAttaching = attachingKey === cardKey;
                  const distanceText = formatSuggestionDistance(suggestion.distanceMeters);
                  const hasRating =
                    typeof suggestion.rating === 'number' && suggestion.rating > 0;
                  const imgSrc =
                    suggestion.imageUrl && !failedImages[cardKey]
                      ? suggestion.imageUrl
                      : fallbackFoodImage;

                  return (
                    <div
                      key={cardKey}
                      className="shrink-0 w-[240px] sm:w-[254px] h-[76px] rounded-xl border border-dashed border-slate-200 hover:border-slate-300 bg-white hover:shadow-sm transition-all flex items-center overflow-hidden group/food-card"
                    >
                      <div className="w-[70px] h-full shrink-0 bg-slate-100 overflow-hidden">
                        <img
                          src={imgSrc}
                          alt={suggestion.name}
                          loading="lazy"
                          onError={() =>
                            setFailedImages((prev) =>
                              prev[cardKey] ? prev : { ...prev, [cardKey]: true }
                            )
                          }
                          className="w-full h-full object-cover group-hover/food-card:scale-105 transition-transform duration-300"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onInspect?.({
                            item,
                            suggestion,
                            mealSlotLabel: data?.mealSlotLabel,
                            anchorName: data?.anchor?.name,
                          })
                        }
                        className="min-w-0 flex-1 h-full px-3 py-1.5 flex flex-col justify-center text-left cursor-pointer"
                        title={suggestion.address || suggestion.name}
                      >
                        <span className="text-[13.5px] font-semibold text-slate-800 leading-tight line-clamp-2">
                          {suggestion.name}
                        </span>
                        {(hasRating || distanceText) && (
                          <span className="text-[10.5px] text-slate-500 truncate mt-0.5 flex items-center gap-1.5">
                            {hasRating && (
                              <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                                <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                                {suggestion.rating!.toFixed(1)}
                              </span>
                            )}
                            {hasRating && distanceText && <span>•</span>}
                            {distanceText && <span>{distanceText}</span>}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(attachingKey)}
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickAdd(item, suggestion);
                        }}
                        aria-label={`Thêm ${suggestion.name} vào ${item.title}`}
                        title={`Thêm ${suggestion.name}`}
                        className="mr-2.5 w-8 h-8 rounded-full bg-slate-100 hover:bg-deep-teal hover:text-white text-slate-600 flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isAttaching ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {canScrollLeft && (
                <button
                  type="button"
                  onClick={() => handleScrollBy(-260)}
                  aria-label="Xem đề xuất trước"
                  className="absolute left-0 top-1 bottom-1 w-8 flex items-center justify-start pl-0.5 bg-gradient-to-r from-white via-white/95 to-transparent text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}

              {canScrollRight && (
                <button
                  type="button"
                  onClick={() => handleScrollBy(260)}
                  aria-label="Xem thêm đề xuất"
                  className="absolute right-0 top-1 bottom-1 w-9 flex items-center justify-end pr-0.5 bg-gradient-to-l from-white via-white/95 to-transparent text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          {data?.warning && (
            <p className="text-[11px] text-amber-700 mt-1">{data.warning}</p>
          )}
        </div>
      )}
    </div>
  );
};
