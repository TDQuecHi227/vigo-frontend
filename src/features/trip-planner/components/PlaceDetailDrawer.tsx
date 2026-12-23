import React, { useState } from 'react';
import {
  Check,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  Plus,
  Star,
  Vote,
  X,
} from 'lucide-react';
import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import type {
  FoodSuggestionItem,
  InspectedFoodSuggestion,
  ItineraryItemResponse,
  RouteLegResponse,
} from '../types/planner.types';
import { getCategoryImage, getFoodSuggestionKey } from '../utils/placeHelpers';

export interface PlaceDetailStop {
  orderNumber: number;
  dayId: string;
  dayNumber: number;
  dayLabel: string;
  color: string;
  item: ItineraryItemResponse;
  place: ResolvedPlaceResponse & { latitude: number; longitude: number };
}

export interface PreviewSearchPlaceData {
  item: ItineraryItemResponse;
  place: ResolvedPlaceResponse;
  hasPendingPoll: boolean;
  isBusy?: boolean;
}

interface PlaceDetailDrawerProps {
  inspectedSuggestion?: InspectedFoodSuggestion | null;
  previewSearchPlace?: PreviewSearchPlaceData | null;
  selectedStop?: PlaceDetailStop | null;
  incomingLeg?: RouteLegResponse;
  canWrite?: boolean;
  attachingSuggestionKey?: string | null;
  onClose: () => void;
  onQuickAddSuggestion?: (
    item: ItineraryItemResponse,
    suggestion: FoodSuggestionItem
  ) => void;
  onProposeSuggestionToVote?: (
    item: ItineraryItemResponse,
    suggestion: FoodSuggestionItem
  ) => void;
  onProposeSearchPlace?: (
    item: ItineraryItemResponse,
    place: ResolvedPlaceResponse
  ) => void;
  onOpenComments?: (itemId: string) => void;
}

function formatDrawerDistance(meters?: number | null): string | null {
  if (typeof meters !== 'number' || !Number.isFinite(meters) || meters < 0) {
    return null;
  }
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatDrawerDuration(seconds?: number | null): string | null {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return `${mins} phút`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${hours} giờ` : `${hours} giờ ${rem} phút`;
}

function formatPriceLevel(level?: number | null): string | null {
  if (typeof level !== 'number' || level < 1 || level > 4) return null;
  return '₫'.repeat(Math.round(level));
}

function buildDirectionsUrl(lat?: number | null, lng?: number | null): string | null {
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export const PlaceDetailDrawer: React.FC<PlaceDetailDrawerProps> = ({
  inspectedSuggestion,
  previewSearchPlace,
  selectedStop,
  incomingLeg,
  canWrite = false,
  attachingSuggestionKey,
  onClose,
  onQuickAddSuggestion,
  onProposeSuggestionToVote,
  onProposeSearchPlace,
  onOpenComments,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  if (!inspectedSuggestion && !previewSearchPlace && !selectedStop) {
    return null;
  }

  const fallbackFoodImage = getCategoryImage(['food']);

  if (previewSearchPlace) {
    const { item, place, hasPendingPoll, isBusy = false } = previewSearchPlace;
    const cardKey = `search:${place.externalPlaceId || place.id}`;
    const fallbackPlaceImg = getCategoryImage(place.categories);
    const imgSrc =
      place.imageUrl && !failedImages[cardKey] ? place.imageUrl : fallbackPlaceImg;
    const priceText = formatPriceLevel(place.priceLevel);
    const directionsUrl = buildDirectionsUrl(place.latitude, place.longitude);

    return (
      <div
        role="region"
        aria-label={`Chi tiết ${place.name}`}
        className="absolute left-3 right-3 bottom-3 z-[450] rounded-2xl border border-slate-200 bg-white/98 backdrop-blur-md shadow-xl p-3.5 max-h-[58%] overflow-y-auto space-y-2.5"
      >
        <div className="flex items-start gap-3">
          <img
            src={imgSrc}
            alt={place.name}
            onError={() =>
              setFailedImages((prev) =>
                prev[cardKey] ? prev : { ...prev, [cardKey]: true }
              )
            }
            className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-100 bg-slate-100"
          />

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center flex-wrap gap-1.5">
              {typeof place.rating === 'number' && place.rating > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200/70 px-1.5 py-0.5 rounded-md">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {place.rating.toFixed(1)}
                </span>
              )}
              {priceText && (
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 rounded-md">
                  {priceText}
                </span>
              )}
            </div>
            <h4 className="text-sm font-bold text-slate-900 leading-snug">
              {place.name}
            </h4>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết địa điểm"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {place.description && (
          <p className="text-xs text-slate-700 leading-relaxed line-clamp-2">
            {place.description}
          </p>
        )}

        {place.address && (
          <p className="text-[11px] text-slate-500 flex items-start gap-1.5 leading-snug">
            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{place.address}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          {canWrite && onProposeSearchPlace && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onProposeSearchPlace(item, place)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold px-3 py-2 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              {isBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Vote className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{hasPendingPoll ? 'Thêm vào bình chọn' : 'Mở bình chọn'}</span>
            </button>
          )}

          {directionsUrl && (
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-2 transition-colors"
            >
              <span>Chỉ đường</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    );
  }

  if (inspectedSuggestion) {
    const { item, suggestion, mealSlotLabel, anchorName } = inspectedSuggestion;
    const cardKey = getFoodSuggestionKey(item.id, suggestion);
    const isAttaching = attachingSuggestionKey === cardKey;
    const distText = formatDrawerDistance(suggestion.distanceMeters);
    const priceText = formatPriceLevel(suggestion.priceLevel);
    const directionsUrl = buildDirectionsUrl(suggestion.latitude, suggestion.longitude);
    const imgSrc =
      suggestion.imageUrl && !failedImages[cardKey]
        ? suggestion.imageUrl
        : fallbackFoodImage;

    return (
      <div
        role="region"
        aria-label={`Chi tiết ${suggestion.name}`}
        className="absolute left-3 right-3 bottom-3 z-[450] rounded-2xl border border-slate-200 bg-white/98 backdrop-blur-md shadow-xl p-3.5 max-h-[60%] overflow-y-auto space-y-2.5"
      >
        <div className="flex items-start gap-3">
          <img
            src={imgSrc}
            alt={suggestion.name}
            onError={() =>
              setFailedImages((prev) =>
                prev[cardKey] ? prev : { ...prev, [cardKey]: true }
              )
            }
            className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-100 bg-slate-100"
          />

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center flex-wrap gap-1.5">
              {mealSlotLabel && (
                <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                  {mealSlotLabel}
                </span>
              )}
            </div>
            <h4 className="text-sm font-bold text-slate-900 leading-snug">
              {suggestion.name}
            </h4>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết địa điểm"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {(typeof suggestion.rating === 'number' || priceText || distText) && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
            {typeof suggestion.rating === 'number' && suggestion.rating > 0 && (
              <span className="inline-flex items-center gap-0.5 font-bold text-amber-700 bg-amber-50 border border-amber-200/70 px-1.5 py-0.5 rounded-md">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {suggestion.rating.toFixed(1)}
              </span>
            )}
            {priceText && (
              <span className="font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 rounded-md">
                {priceText}
              </span>
            )}
            {distText && (
              <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                <Navigation className="h-3 w-3 text-slate-400" />
                {anchorName ? `Cách ${anchorName} ${distText}` : distText}
              </span>
            )}
          </div>
        )}

        {suggestion.matchReasons && suggestion.matchReasons.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {suggestion.matchReasons.map((reason) => (
              <span
                key={reason}
                className="bg-secondary-soft text-secondary-hover text-[11px] font-semibold px-2 py-0.5 rounded-full"
              >
                {reason}
              </span>
            ))}
          </div>
        )}

        {suggestion.description && (
          <p className="text-xs text-slate-700 leading-relaxed">
            {suggestion.description}
          </p>
        )}

        {suggestion.specialties && suggestion.specialties.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {suggestion.specialties.map((dish) => (
              <span
                key={dish}
                className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md"
              >
                {dish}
              </span>
            ))}
          </div>
        )}

        {suggestion.address && (
          <p className="text-[11px] text-slate-500 flex items-start gap-1.5 leading-snug">
            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
            <span>{suggestion.address}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          {canWrite && onQuickAddSuggestion && (
            <button
              type="button"
              disabled={Boolean(attachingSuggestionKey)}
              onClick={() => onQuickAddSuggestion(item, suggestion)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold px-3 py-2 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              {isAttaching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              <span>Thêm vào lịch trình</span>
            </button>
          )}

          {canWrite && onProposeSuggestionToVote && (
            <button
              type="button"
              disabled={Boolean(attachingSuggestionKey)}
              onClick={() => onProposeSuggestionToVote(item, suggestion)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Vote className="h-3.5 w-3.5 text-slate-500" />
              <span>Đưa vào bình chọn</span>
            </button>
          )}

          {directionsUrl && (
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-2 transition-colors ml-auto"
            >
              <span>Chỉ đường</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    );
  }

  const stop = selectedStop!;
  const stopKey = `stop:${stop.item.id}`;
  const fallbackStopImage = getCategoryImage(stop.place.categories);
  const stopImg =
    stop.place.imageUrl && !failedImages[stopKey]
      ? stop.place.imageUrl
      : fallbackStopImage;
  const priceText = formatPriceLevel(stop.place.priceLevel);
  const legDist = incomingLeg ? formatDrawerDistance(incomingLeg.distanceMeters) : null;
  const legDur = incomingLeg ? formatDrawerDuration(incomingLeg.durationSeconds) : null;
  const directionsUrl = buildDirectionsUrl(stop.place.latitude, stop.place.longitude);

  return (
    <div
      role="region"
      aria-label={`Chi tiết ${stop.place.name || stop.item.title}`}
      className="absolute left-3 right-3 bottom-3 z-[450] rounded-2xl border border-slate-200 bg-white/98 backdrop-blur-md shadow-xl p-3.5 max-h-[58%] overflow-y-auto space-y-2.5"
    >
      <div className="flex items-start gap-3">
        <img
          src={stopImg}
          alt={stop.place.name || stop.item.title}
          onError={() =>
            setFailedImages((prev) =>
              prev[stopKey] ? prev : { ...prev, [stopKey]: true }
            )
          }
          className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-100 bg-slate-100"
        />

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center flex-wrap gap-1.5">
            <span
              className="w-5 h-5 rounded-full text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0"
              style={{ backgroundColor: stop.color }}
            >
              {stop.orderNumber}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full">
              <Check className="h-2.5 w-2.5" />
              Đã thêm
            </span>
          </div>
          <h4 className="text-sm font-bold text-slate-900 leading-snug">
            {stop.place.name || stop.item.title}
          </h4>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chi tiết địa điểm"
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
        {(stop.item.startTime || stop.item.endTime) && (
          <span className="inline-flex items-center gap-1 font-semibold text-blue-700 bg-blue-50 border border-blue-200/70 px-1.5 py-0.5 rounded-md">
            <Clock className="h-3 w-3" />
            {stop.item.startTime || '--:--'} – {stop.item.endTime || '--:--'}
          </span>
        )}
        {typeof stop.place.rating === 'number' && stop.place.rating > 0 && (
          <span className="inline-flex items-center gap-0.5 font-bold text-amber-700 bg-amber-50 border border-amber-200/70 px-1.5 py-0.5 rounded-md">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {stop.place.rating.toFixed(1)}
          </span>
        )}
        {priceText && (
          <span className="font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 rounded-md">
            {priceText}
          </span>
        )}
        {legDur && legDist && (
          <span className="inline-flex items-center gap-1 font-medium text-slate-600">
            <Navigation className="h-3 w-3 text-slate-400" />
            Cách điểm trước: {legDur} • {legDist}
          </span>
        )}
      </div>

      {stop.place.description && (
        <p className="text-xs text-slate-700 leading-relaxed">
          {stop.place.description}
        </p>
      )}

      {stop.place.specialties && stop.place.specialties.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {stop.place.specialties.map((dish) => (
            <span
              key={dish}
              className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md"
            >
              {dish}
            </span>
          ))}
        </div>
      )}

      {stop.place.address && (
        <p className="text-[11px] text-slate-500 flex items-start gap-1.5 leading-snug">
          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
          <span>{stop.place.address}</span>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
        {directionsUrl && (
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-secondary-soft hover:bg-secondary/60 text-secondary-hover text-xs font-bold px-3 py-2 transition-colors"
          >
            <span>Chỉ đường</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
        {onOpenComments && (
          <button
            type="button"
            onClick={() => onOpenComments(stop.item.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-2 transition-colors cursor-pointer"
          >
            <MessageCircle className="h-3.5 w-3.5 text-slate-500" />
            <span>Thảo luận</span>
          </button>
        )}
      </div>
    </div>
  );
};
