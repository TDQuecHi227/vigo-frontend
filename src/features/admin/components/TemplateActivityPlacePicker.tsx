import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, MapPin, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { placeApi } from '@/features/place/api/placeApi';
import type { PlaceSearchResult } from '@/features/place/types/place.types';

interface TemplateActivityPlacePickerProps {
  placeId?: string | null;
  destinationHint?: string;
  onChange: (nextPlaceId: string) => void;
}

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export function TemplateActivityPlacePicker({
  placeId,
  destinationHint,
  onChange,
}: TemplateActivityPlacePickerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const trimmedId = placeId?.trim() ?? '';
  const hasValidPlaceId = OBJECT_ID_REGEX.test(trimmedId);

  const resolvedQuery = useQuery({
    queryKey: ['admin-template-place', trimmedId],
    queryFn: ({ signal }) => placeApi.getPlaceById(trimmedId, signal),
    enabled: hasValidPlaceId,
    staleTime: 300_000,
    retry: false,
  });

  const handleSearch = async () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    const searchQuery =
      destinationHint && !trimmed.toLowerCase().includes(destinationHint.toLowerCase())
        ? `${trimmed}, ${destinationHint}`
        : trimmed;

    setIsSearching(true);
    try {
      const list = await placeApi.searchPlaces({ q: searchQuery, limit: 6 });
      setResults(list);
      setIsDropdownOpen(true);
    } catch {
      toast.error('Không thể tìm kiếm địa điểm. Vui lòng thử lại.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelect = async (place: PlaceSearchResult) => {
    if (!place.externalPlaceId || isResolving) return;
    setIsResolving(true);
    try {
      const resolved = await placeApi.resolvePlace(place.externalPlaceId);
      onChange(resolved.id);
      setIsDropdownOpen(false);
      setQuery('');
      setResults([]);
    } catch {
      toast.error('Không thể gắn địa điểm này. Vui lòng thử địa điểm khác.');
    } finally {
      setIsResolving(false);
    }
  };

  if (hasValidPlaceId) {
    const displayLabel = resolvedQuery.data?.name || 'Địa điểm đã gắn';
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-secondary/40 bg-secondary-soft/70 px-2.5 py-1.5 text-xs">
        <span className="inline-flex items-center gap-1.5 min-w-0 font-semibold text-secondary-hover">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate" title={resolvedQuery.data?.address || trimmedId}>
            {resolvedQuery.isLoading ? 'Đang tải tên địa điểm...' : displayLabel}
          </span>
        </span>
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Bỏ gắn địa điểm"
          title="Bỏ gắn địa điểm"
          className="p-0.5 rounded text-secondary-hover hover:text-error cursor-pointer shrink-0"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-1">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleSearch();
            }
          }}
          placeholder="Tìm địa điểm gắn kèm (tùy chọn)..."
          className="w-full rounded-lg border border-border-default bg-card px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        <button
          type="button"
          disabled={isSearching || !query.trim()}
          onClick={() => void handleSearch()}
          aria-label="Tìm địa điểm"
          title="Tìm địa điểm"
          className="inline-flex items-center justify-center rounded-lg border border-border-default bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-primary hover:bg-card disabled:opacity-50 cursor-pointer shrink-0"
        >
          {isSearching || isResolving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Search className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {isDropdownOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-xl border border-border-default bg-card shadow-lg p-1 max-h-48 overflow-y-auto">
          {results.length === 0 ? (
            <div className="px-2.5 py-2 text-xs text-ink-secondary">
              Không tìm thấy địa điểm phù hợp.
            </div>
          ) : (
            results.map((place, idx) => (
              <button
                key={place.externalPlaceId || `${place.name}-${idx}`}
                type="button"
                disabled={isResolving}
                onClick={() => void handleSelect(place)}
                className="w-full text-left rounded-lg px-2.5 py-1.5 hover:bg-surface transition-colors cursor-pointer disabled:opacity-50"
              >
                <div className="text-xs font-semibold text-ink-primary truncate">
                  {place.name}
                </div>
                {place.address && (
                  <div className="text-[11px] text-ink-secondary truncate">
                    {place.address}
                  </div>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
