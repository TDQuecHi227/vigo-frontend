import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { MapPin, Search, Loader2, X, AlertCircle } from 'lucide-react';
import { placeApi } from '@/features/place/api/placeApi';
import type { PlaceSearchResult } from '@/features/place/types/place.types';
import type { TripRole } from '@/features/trip/types/trip.types';
import { useDebounce } from '@/hooks/useDebounce';
import type { ItineraryDay } from '../types/planner.types';
import type { VoteResponse } from '../types/vote.types';
import { formatCategoryLabel } from '../utils/placeHelpers';

interface CreatePollModalProps {
  isOpen: boolean;
  onClose: () => void;
  days: ItineraryDay[];
  votesByItemId: Record<string, VoteResponse[]>;
  currentUserRole?: TripRole;
  initialItemId?: string;
  initialPlace?: PlaceSearchResult | null;
  destinationQuery?: string;
  latitude?: number;
  longitude?: number;
  onSubmit: (payload: {
    itemId: string;
    place: PlaceSearchResult;
    expiresAt?: string;
    runoffDurationSeconds?: number;
    comment?: string;
  }) => Promise<void>;
}

function defaultDatetimeLocal(hoursAhead = 24): string {
  const d = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

const CreatePollModalBody: React.FC<Omit<CreatePollModalProps, 'isOpen'>> = ({
  onClose,
  days,
  votesByItemId,
  currentUserRole,
  initialItemId,
  initialPlace = null,
  destinationQuery = 'Đà Nẵng',
  latitude,
  longitude,
  onSubmit,
}) => {
  const allItems = useMemo(
    () =>
      days.flatMap((day, idx) =>
        (day.items || []).map((item) => ({
          dayLabel: day.label || `Ngày ${day.dayNumber || idx + 1}`,
          item,
        }))
      ),
    [days]
  );

  const defaultItemId =
    (initialItemId && allItems.find((x) => x.item.id === initialItemId)?.item.id) ||
    allItems.find((x) => !x.item.placeId)?.item.id ||
    allItems[0]?.item.id ||
    '';

  const [selectedItemId, setSelectedItemId] = useState<string>(defaultItemId);
  const [selectedPlace, setSelectedPlace] = useState<PlaceSearchResult | null>(
    initialPlace || null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PlaceSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [expiresAtLocal, setExpiresAtLocal] = useState(() => defaultDatetimeLocal(24));
  const [runoffMinutes, setRunoffMinutes] = useState(30);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const debouncedQuery = useDebounce(searchQuery, 300);

  const selectedEntry = useMemo(
    () => allItems.find((x) => x.item.id === selectedItemId),
    [allItems, selectedItemId]
  );

  const pendingVote = useMemo(() => {
    if (!selectedItemId) return undefined;
    return (votesByItemId[selectedItemId] || []).find(
      (v) => v.resolutionState === 'PENDING'
    );
  }, [votesByItemId, selectedItemId]);

  const mode: 'NO_ITEMS' | 'ADD_OPTION' | 'CLOSED_PENDING' | 'REPLACEMENT' | 'CREATE_NEW' =
    useMemo(() => {
      if (!selectedEntry) return 'NO_ITEMS';
      if (pendingVote) {
        return pendingVote.status === 'OPEN' ? 'ADD_OPTION' : 'CLOSED_PENDING';
      }
      if (selectedEntry.item.placeId) return 'REPLACEMENT';
      return 'CREATE_NEW';
    }, [selectedEntry, pendingVote]);

  const isOrganizer = currentUserRole === 'ORGANIZER';
  const isBlockedReplacement = mode === 'REPLACEMENT' && !isOrganizer;

  useEffect(() => {
    if (selectedPlace) return;
    const trimmedQuery = debouncedQuery.trim();
    if (!trimmedQuery) {
      return;
    }

    let active = true;

    const params: {
      q: string;
      latitude?: number;
      longitude?: number;
      radiusMeters?: number;
      limit: number;
    } = {
      q: trimmedQuery,
      limit: 10,
    };

    if (latitude && longitude) {
      params.latitude = latitude;
      params.longitude = longitude;
      params.radiusMeters = 20000;
    }

    void Promise.resolve()
      .then(() => {
        if (active) setIsSearching(true);
        return placeApi.searchPlaces(params);
      })
      .then((res) => {
        if (active) setSearchResults(res || []);
      })
      .catch(() => {
        if (active) setSearchResults([]);
      })
      .finally(() => {
        if (active) setIsSearching(false);
      });

    return () => {
      active = false;
    };
  }, [selectedPlace, debouncedQuery, latitude, longitude]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemId || !selectedPlace) return;
    if (mode === 'CLOSED_PENDING' || isBlockedReplacement) return;

    const needsSchedule = mode === 'CREATE_NEW' || mode === 'REPLACEMENT';
    const expiresDate = needsSchedule ? new Date(expiresAtLocal) : null;
    if (needsSchedule && (!expiresDate || Number.isNaN(expiresDate.getTime()))) {
      return;
    }

    try {
      setIsSubmitting(true);
      await onSubmit({
        itemId: selectedItemId,
        place: selectedPlace,
        expiresAt: needsSchedule && expiresDate ? expiresDate.toISOString() : undefined,
        runoffDurationSeconds: needsSchedule
          ? Math.max(1, Math.round(runoffMinutes)) * 60
          : undefined,
        comment: comment.trim() || undefined,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-2 text-left">
      {/* 1. Target activity select */}
      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1.5">
          Hoạt động trong lịch trình
        </label>
        {allItems.length === 0 ? (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
            Chưa có hoạt động nào trong lịch trình. Hãy thêm hoạt động trước khi mở bình chọn.
          </div>
        ) : (
          <select
            value={selectedItemId}
            onChange={(e) => setSelectedItemId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          >
            {days.map((day, idx) => {
              const items = day.items || [];
              if (items.length === 0) return null;
              const label = day.label || `Ngày ${day.dayNumber || idx + 1}`;
              return (
                <optgroup key={day.id} label={label}>
                  {items.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.startTime ? `${it.startTime} - ` : ''}
                      {it.title}
                      {it.placeId ? ' (Đã có địa điểm)' : ''}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>
        )}
      </div>

      {/* Mode status hint */}
      {mode === 'ADD_OPTION' && (
        <div className="p-2.5 rounded-xl bg-orange-50 border border-orange-200/70 text-[11.5px] text-orange-800 font-medium">
          Hoạt động này đang có cuộc bình chọn mở. Địa điểm bạn chọn sẽ được thêm thành phương án mới để cả nhóm bỏ phiếu.
        </div>
      )}
      {mode === 'CLOSED_PENDING' && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11.5px] text-rose-700 font-medium flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            Cuộc bình chọn của hoạt động này đã đóng nhận địa điểm mới. Vui lòng tổng kết hoặc chốt ở cột Thảo luận.
          </span>
        </div>
      )}
      {mode === 'REPLACEMENT' && (
        <div
          className={`p-2.5 rounded-xl border text-[11.5px] font-medium ${isOrganizer
            ? 'bg-blue-50 border-blue-200 text-blue-800'
            : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
        >
          {isOrganizer
            ? 'Hoạt động đã có địa điểm. Thao tác này sẽ mở chu kỳ bình chọn đổi địa điểm mới.'
            : 'Hoạt động đã chốt địa điểm. Chỉ Trưởng nhóm mới có quyền mở bình chọn đổi địa điểm.'}
        </div>
      )}

      {/* 2. Place selection */}
      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1.5">
          Địa điểm đề xuất
        </label>
        {selectedPlace ? (
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-orange-50/50 border border-orange-200">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#FF6500] text-white flex items-center justify-center shrink-0">
                <MapPin className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {selectedPlace.name}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {selectedPlace.address || formatCategoryLabel(selectedPlace.categories)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPlace(null)}
              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
              title="Chọn địa điểm khác"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="relative flex items-center">
              <Search className="absolute left-3 h-4 w-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                const next = e.target.value;
                setSearchQuery(next);
                if (!next.trim()) setSearchResults([]);
              }}
                placeholder={`Tìm địa điểm tại ${destinationQuery}...`}
                className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
              {isSearching && (
                <Loader2 className="absolute right-3 h-3.5 w-3.5 animate-spin text-[#FF6500]" />
              )}
            </div>

            {searchResults.length > 0 && (
              <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white">
                {searchResults.map((place) => (
                  <button
                    key={place.externalPlaceId}
                    type="button"
                    onClick={() => setSelectedPlace(place)}
                    className="w-full text-left px-3 py-2 hover:bg-orange-50/60 transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {place.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {formatCategoryLabel(place.categories)} • {place.address}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Optional proposal comment */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-xs font-bold text-slate-700">
            Bình luận / Lý do đề xuất (tùy chọn)
          </label>
          {comment.length > 0 && (
            <span className="text-[10px] text-slate-400">
              {comment.length}/2000
            </span>
          )}
        </div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
          maxLength={2000}
          autoFocus={Boolean(initialItemId && initialPlace)}
          placeholder='Ví dụ: "Ở đây giá rẻ mà ngon, gần biển tiện di chuyển..."'
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 resize-none"
        />
      </div>

      {/* 4. Deadline & Runoff (only when creating a new vote cycle) */}
      {(mode === 'CREATE_NEW' || mode === 'REPLACEMENT') && !isBlockedReplacement && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Hạn chót bình chọn
            </label>
            <input
              type="datetime-local"
              value={expiresAtLocal}
              onChange={(e) => setExpiresAtLocal(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Vòng phụ nếu hòa (phút)
            </label>
            <input
              type="number"
              min={1}
              max={1440}
              value={runoffMinutes}
              onChange={(e) => setRunoffMinutes(Number(e.target.value) || 30)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Hủy
        </Button>
        <Button
          type="submit"
          variant="primary"
          size="sm"
          isLoading={isSubmitting}
          disabled={
            isSubmitting ||
            !selectedItemId ||
            !selectedPlace ||
            mode === 'CLOSED_PENDING' ||
            mode === 'NO_ITEMS' ||
            isBlockedReplacement
          }
          className="rounded-full px-5 font-bold shadow-sm"
        >
          {mode === 'ADD_OPTION'
            ? 'Thêm vào bình chọn'
            : mode === 'REPLACEMENT'
              ? 'Mở bình chọn đổi địa điểm'
              : 'Mở cuộc biểu quyết'}
        </Button>
      </div>
    </form>
  );
};

export const CreatePollModal: React.FC<CreatePollModalProps> = ({
  isOpen,
  onClose,
  initialItemId,
  initialPlace,
  ...rest
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Đề xuất địa điểm bình chọn"
      description="Chọn hoạt động và địa điểm thực tế để mở hoặc bổ sung vào cuộc bình chọn nhóm."
      maxWidth="md"
    >
      {isOpen && (
        <CreatePollModalBody
          key={`${initialItemId || 'none'}-${initialPlace?.externalPlaceId || 'empty'}`}
          onClose={onClose}
          initialItemId={initialItemId}
          initialPlace={initialPlace}
          {...rest}
        />
      )}
    </Modal>
  );
};
