import React, { useState, useEffect } from 'react';
import {
  Search,
  X,
  Plus,
  Compass,
  MoveRight,
  Sparkles,
  Loader2,
} from 'lucide-react';
import type { PlaceSearchResult } from '../types/planner.types';
import { itineraryApi } from '../api/itineraryApi';
import { useDebounce } from '@/hooks/useDebounce';

interface InlinePlaceSearchProps {
  onSelectPlace: (place: PlaceSearchResult) => void;
  onOpenVotingProposal?: (place: PlaceSearchResult) => void;
  targetTimeSlotLabel?: string;
}

export const InlinePlaceSearch: React.FC<InlinePlaceSearchProps> = ({
  onSelectPlace,
  onOpenVotingProposal,
  targetTimeSlotLabel,
}) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<PlaceSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const debouncedQuery = useDebounce(query, 350);

  useEffect(() => {
    let active = true;
    if (!isOpen) return;

    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      return;
    }

    void Promise.resolve()
      .then(() => {
        if (active) setIsLoading(true);
        return itineraryApi.searchPlaces(trimmed, 8);
      })
      .then((data) => {
        if (active) {
          setResults(data);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setResults([]);
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [debouncedQuery, isOpen]);

  return (
    <div className="space-y-3 pt-1 select-none">
      <div className="relative">
        {/* Search Input Bar */}
        <div
          className={`flex items-center bg-white border-2 rounded-2xl px-3.5 py-2.5 transition-all shadow-sm ${
            isOpen
              ? 'border-[#FF6500] ring-2 ring-orange-500/20'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <Search className="h-4 w-4 text-orange-500 mr-2 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              if (!next.trim()) setResults([]);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder={
              targetTimeSlotLabel
                ? `Tìm địa điểm thêm vào mốc ${targetTimeSlotLabel}...`
                : 'Tìm kiếm địa điểm, món ngon, khách sạn...'
            }
            className="w-full bg-transparent text-[13px] placeholder:text-slate-400 focus:outline-none text-slate-800"
          />

          {isLoading && (
            <Loader2 className="h-4 w-4 text-orange-500 animate-spin mr-1.5 shrink-0" />
          )}

          {query && !isLoading && (
            <button
              onClick={() => setQuery('')}
              className="w-5 h-5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors mr-1"
              title="Xóa tìm kiếm"
            >
              <X className="h-3 w-3" />
            </button>
          )}

          <div className="flex items-center gap-1 shrink-0 ml-1.5 pl-2 border-l border-slate-200">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="w-7 h-7 rounded-lg bg-orange-50 text-[#FF6500] flex items-center justify-center transition-colors hover:bg-orange-100"
              title="Danh sách gợi ý"
            >
              <Sparkles className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Autocomplete Dropdown Menu */}
        {isOpen && (
          <div className="mt-2 bg-white border border-slate-200/90 rounded-2xl shadow-xl overflow-hidden z-30 transition-all divide-y divide-slate-100">
            <div className="px-3.5 py-2 bg-slate-50/80 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5 text-[#FF6500]" />
                Kết quả tìm kiếm API ({results.length} địa điểm)
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                Dữ liệu trực tiếp từ máy chủ
              </span>
            </div>

            {/* Results List */}
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto no-scrollbar">
              {results.map((result) => (
                <div
                  key={result.externalPlaceId}
                  className="p-3 hover:bg-orange-50/30 transition-colors flex items-start justify-between gap-3 group cursor-pointer"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h5 className="text-[13px] font-bold text-slate-900 group-hover:text-[#FF6500] transition-colors leading-snug">
                          {result.name}
                        </h5>
                        {result.categories && result.categories[0] && (
                          <span className="text-[10px] font-semibold text-orange-700 bg-orange-50 px-1.5 py-0.2 rounded border border-orange-200/60">
                            {result.categories[0]}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {result.address || 'Địa chỉ đang cập nhật'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-center">
                    <button
                      onClick={() => {
                        onSelectPlace(result);
                        setIsOpen(false);
                      }}
                      className="flex items-center gap-1 bg-[#FF6500] hover:bg-[#E55A00] text-white px-2.5 py-1.5 rounded-lg text-[11px] font-bold shadow-sm transition-all active:scale-[0.98]"
                      title="Thêm ngay vào mốc giờ"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Thêm vào</span>
                    </button>
                    {onOpenVotingProposal && (
                      <button
                        onClick={() => {
                          onOpenVotingProposal(result);
                          setIsOpen(false);
                        }}
                        className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-all"
                        title="Đề xuất biểu quyết nhóm"
                      >
                        <MoveRight className="h-3 w-3 text-slate-500" />
                        <span>Mở vote</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {!isLoading && results.length === 0 && (
                <div className="p-4 text-center text-xs text-slate-400">
                  {query.trim()
                    ? 'Không tìm thấy địa điểm phù hợp từ API.'
                    : 'Nhập tên địa điểm, quán ăn hoặc khách sạn để bắt đầu tìm kiếm.'}
                </div>
              )}
            </div>

            {/* Footer with Hint */}
            <div className="px-3.5 py-2 bg-slate-50 text-[11px] text-slate-500 flex items-center justify-between border-t border-slate-100">
              <span className="text-[#EA580C] font-medium flex items-center gap-1">
                Kéo thẻ sang cột phải để mở bình chọn nhóm
              </span>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-700 font-medium text-[11px]"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
