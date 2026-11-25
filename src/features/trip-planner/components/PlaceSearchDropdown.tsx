import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  MapPin,
  X,
  Utensils,
  Landmark,
  Star,
  Loader2,
  Compass,
} from 'lucide-react';
import { placeApi } from '@/features/place/api/placeApi';
import { useDebounce } from '@/hooks/useDebounce';
import { ALL_GEOAPIFY_CATEGORIES } from '../constants/geoapifyCategories';
import {
  formatCategoryLabel,
  getCategoryIconType,
  getCategoryImage,
} from '../utils/placeHelpers';

export interface SelectedPlaceData {
  title: string;
  address?: string;
  imageUrl?: string;
  costVND?: number;
  category?: string;
  latitude?: number;
  longitude?: number;
  externalPlaceId?: string;
}

interface PlaceSearchDropdownProps {
  itemId?: string;
  dayLabel?: string;
  startTime?: string;
  endTime?: string;
  slotTitle?: string;
  destinationQuery?: string;
  areaId?: string;
  categories?: string;
  latitude?: number;
  longitude?: number;
  onSelectPlace: (place: SelectedPlaceData) => void;
  onDeleteSlot?: () => void;
  onClose?: () => void;
  placeholder?: string;
}

interface PlaceResultItem {
  id: string;
  name: string;
  address: string;
  latitude?: number;
  longitude?: number;
  categoryLabel: string;
  iconType: 'dining' | 'landmark' | 'map';
  imageUrl: string;
  rating?: number;
  costVND?: number;
}

// Fallback coordinates for prominent Vietnamese tourist destinations
const KNOWN_DESTINATIONS: Record<string, { lat: number; lon: number }> = {
  'đà lạt': { lat: 11.9404, lon: 108.4583 },
  'da lat': { lat: 11.9404, lon: 108.4583 },
  'đà nẵng': { lat: 16.0544, lon: 108.2022 },
  'da nang': { lat: 16.0544, lon: 108.2022 },
  'hà nội': { lat: 21.0285, lon: 105.8542 },
  'ha noi': { lat: 21.0285, lon: 105.8542 },
  'hồ chí minh': { lat: 10.8231, lon: 106.6297 },
  'sài gòn': { lat: 10.8231, lon: 106.6297 },
  'nha trang': { lat: 12.2388, lon: 109.1967 },
  'phú quốc': { lat: 10.2899, lon: 103.9840 },
  'hội an': { lat: 15.8801, lon: 108.3380 },
  'huế': { lat: 16.4637, lon: 107.5909 },
  'sa pa': { lat: 22.3364, lon: 103.8438 },
  'hà giang': { lat: 22.8233, lon: 104.9839 },
  'vũng tàu': { lat: 10.3460, lon: 107.0843 },
  'quy nhơn': { lat: 13.7820, lon: 109.2197 },
};

function getEffectiveCoords(
  latitude?: number,
  longitude?: number,
  destinationQuery = 'Đà Nẵng'
): { lat: number; lon: number } {
  if (latitude && longitude) {
    return { lat: latitude, lon: longitude };
  }
  const normalized = (destinationQuery || '')
    .toLowerCase()
    .replace(/^(đi|chuyến đi|du lịch|khám phá|tour)\s+/i, '')
    .trim();
  for (const [key, coords] of Object.entries(KNOWN_DESTINATIONS)) {
    if (normalized.includes(key)) {
      return { lat: coords.lat, lon: coords.lon };
    }
  }
  return { lat: 10.3460, lon: 107.0843 }; // Fallback Vũng Tàu
}

export const PlaceSearchDropdown: React.FC<PlaceSearchDropdownProps> = ({
  itemId,
  dayLabel,
  startTime,
  endTime,
  slotTitle,
  destinationQuery = 'Đà Nẵng',
  areaId,
  categories,
  latitude,
  longitude,
  onSelectPlace,
  onDeleteSlot,
  onClose,
  placeholder = 'Tìm kiếm địa điểm thực tế từ máy chủ...',
}) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<PlaceResultItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  const effectiveCoords = getEffectiveCoords(latitude, longitude, destinationQuery);
  const effectiveLat = effectiveCoords.lat;
  const effectiveLon = effectiveCoords.lon;

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const debouncedQuery = useDebounce(query, 300);

  // Lấy mã danh mục Geoapify chuẩn từ prop categories (chấp nhận id 'catering' hoặc tên trong bảng ALL_GEOAPIFY_CATEGORIES)
  const resolvedCategory = useMemo(() => {
    if (!categories) return undefined;
    const clean = categories.trim().toLowerCase();

    // 1. Khớp trực tiếp theo ID Geoapify chuẩn (ví dụ: 'catering', 'tourism', 'accommodation')
    const foundById = ALL_GEOAPIFY_CATEGORIES.find((c) => c.id.toLowerCase() === clean);
    if (foundById) return foundById.id;

    // 2. Khớp theo Tên tiếng Việt trong danh mục hệ thống (ví dụ: 'Quán ăn & Cà phê' -> 'catering')
    const foundByName = ALL_GEOAPIFY_CATEGORIES.find((c) => c.name.toLowerCase() === clean);
    if (foundByName) return foundByName.id;

    // 3. Nếu chuỗi đã đúng chuẩn cú pháp Geoapify (dùng cho các subcategory mở rộng như catering.restaurant)
    if (/^[a-z][a-z0-9_]*(?:\.[a-z0-9_]+)*(?:,[a-z][a-z0-9_]*(?:\.[a-z0-9_]+)*)*$/.test(clean)) {
      return clean;
    }

    // Không gửi chuỗi tự do có dấu hoặc khoảng trắng lên máy chủ để tránh lỗi HTTP 400
    return undefined;
  }, [categories]);

  // Call real BE search API: GET /api/places/search with areaId OR latitude/longitude
  useEffect(() => {
    if (!isOpen) return;

    let active = true;

    const searchParams: {
      q?: string;
      areaId?: string;
      categories?: string;
      latitude?: number;
      longitude?: number;
      radiusMeters?: number;
      limit?: number;
    } = {
      q: debouncedQuery.trim() || undefined,
      categories: resolvedCategory,
      limit: 15,
    };

    if (areaId) {
      searchParams.areaId = areaId;
    } else {
      searchParams.latitude = effectiveLat;
      searchParams.longitude = effectiveLon;
      searchParams.radiusMeters = 20000; // 20km circle around city
    }

    void Promise.resolve()
      .then(() => {
        if (active) setIsLoading(true);
        return placeApi.searchPlaces(searchParams);
      })
      .then((places) => {
        if (!active) return;

        const mapped: PlaceResultItem[] = (places || []).map((p) => ({
          id: p.externalPlaceId,
          name: p.name,
          address: p.address || 'Địa danh du lịch',
          latitude: p.latitude,
          longitude: p.longitude,
          categoryLabel: formatCategoryLabel(p.categories),
          iconType: getCategoryIconType(p.categories),
          imageUrl: getCategoryImage(p.categories),
          rating: p.rating,
        }));

        setResults(mapped);
      })
      .catch((err) => {
        console.error('Error fetching places from BE:', err);
        if (active) setResults([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedQuery, isOpen, effectiveLat, effectiveLon, areaId, resolvedCategory]);

  const handleSelectDirect = (item: PlaceResultItem) => {
    if (isDraggingRef.current) return;
    onSelectPlace({
      title: item.name,
      address: item.address,
      imageUrl: item.imageUrl,
      costVND: item.costVND,
      category: item.categoryLabel,
      latitude: item.latitude,
      longitude: item.longitude,
      externalPlaceId: item.id,
    });
    setIsOpen(false);
  };

  const handleDragStart = (e: React.DragEvent, item: PlaceResultItem) => {
    isDraggingRef.current = true;
    const payload = {
      itemId,
      title: item.name,
      name: item.name,
      address: item.address,
      imageUrl: item.imageUrl,
      costVND: item.costVND,
      category: item.categoryLabel,
      rating: item.rating,
      dayLabel,
      startTime,
      endTime,
      slotTitle,
      latitude: item.latitude,
      longitude: item.longitude,
      externalPlaceId: item.id,
    };
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.setData('text/plain', item.name);
    e.dataTransfer.effectAllowed = 'copyMove';
  };

  return (
    <div ref={containerRef} className="relative w-full select-none">
      {/* 1. Search input pill */}
      <div className="flex items-center gap-2">
        <div className="flex-1 relative flex items-center bg-slate-100 hover:bg-slate-200/60 focus-within:bg-white border border-slate-200/90 hover:border-slate-300 rounded-2xl px-3.5 py-2 shadow-2xs transition-all focus-within:ring-2 focus-within:ring-orange-500/20 focus-within:border-orange-500">
          <MapPin className="h-4 w-4 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder={placeholder}
            className="w-full bg-transparent text-xs sm:text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none font-medium"
          />

          {isLoading && (
            <Loader2 className="h-3.5 w-3.5 text-orange-500 animate-spin mr-1.5 shrink-0" />
          )}

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults([]);
              }}
              className="p-1 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer mr-1"
              title="Xóa tìm kiếm"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {onDeleteSlot && (
          <button
            type="button"
            onClick={onDeleteSlot}
            className="text-xs text-slate-400 hover:text-red-500 font-medium px-2 py-1.5 transition-colors cursor-pointer shrink-0"
          >
            Xóa
          </button>
        )}
      </div>

      {/* 2. Floating Dropdown Menu from Real BE API */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-slate-200/90 rounded-2xl shadow-xl p-2 z-40 max-h-80 overflow-y-auto no-scrollbar space-y-1 animate-in fade-in duration-150">
          {isLoading && results.length === 0 ? (
            <div className="py-8 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#FF6500]" />
              <span className="font-medium">Đang tìm kiếm từ máy chủ ViGo...</span>
            </div>
          ) : results.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs space-y-1">
              <Compass className="h-6 w-6 mx-auto mb-1 text-slate-300 stroke-1" />
              <p className="font-medium text-slate-600">
                {query ? `Không tìm thấy địa điểm nào cho "${query}" tại ${destinationQuery}` : 'Chưa có kết quả tìm kiếm'}
              </p>
              <p className="text-[11px] text-slate-400">
                Thử tìm tên món ăn, quán cà phê hoặc điểm du lịch khác
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1 flex items-center justify-between">
                <span>Địa điểm tại {destinationQuery} ({results.length})</span>
                <span className="text-[10px] text-orange-600 font-medium lowercase">Bấm hoặc kéo vào dropzone để mở vote</span>
              </div>

              {results.map((item) => (
                <div
                  key={item.id}
                  draggable={true}
                  onDragStart={(e) => handleDragStart(e, item)}
                  onDragEnd={() => {
                    setTimeout(() => {
                      isDraggingRef.current = false;
                    }, 0);
                  }}
                  onClick={() => handleSelectDirect(item)}
                  className="p-2.5 hover:bg-slate-50 active:bg-orange-50/60 rounded-xl transition-all flex items-center justify-between gap-3 group cursor-grab active:cursor-grabbing border border-transparent hover:border-slate-200"
                  title="Bấm để đề xuất địa điểm vào bình chọn nhóm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.iconType === 'dining' ? (
                      <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF6500] shrink-0">
                        <Utensils className="h-4 w-4" />
                      </div>
                    ) : item.iconType === 'landmark' ? (
                      <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                        <Landmark className="h-4 w-4" />
                      </div>
                    ) : (
                      <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200/60 flex items-center justify-center text-slate-600 shrink-0 group-hover:bg-orange-50 group-hover:text-[#FF6500] transition-colors">
                        <MapPin className="h-4 w-4" />
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-[13px] font-bold text-slate-900 group-hover:text-[#FF6500] transition-colors truncate">
                          {item.name}
                        </h4>
                        {item.rating && (
                          <span className="inline-flex items-center gap-0.5 text-amber-500 text-xs font-semibold">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            <span>{item.rating}</span>
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {item.categoryLabel} • {item.address}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Bottom Close Button */}
          <div className="pt-2 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onClose?.();
              }}
              className="text-xs font-medium text-slate-400 hover:text-slate-600 px-3 py-1 rounded-lg transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
