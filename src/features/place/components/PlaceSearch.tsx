import { useEffect, useId, useRef, useState, type DragEvent } from 'react';
import { Compass, Loader2, MapPin, Search, X } from 'lucide-react';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import type { PlaceCategory, PlaceSearchResult, ResolvedPlaceResponse } from '../types/place.types';
import { usePlaceSearch } from '../hooks/usePlaceSearch';
import { placeErrorMessage } from '../utils/placePresentation';

const categories: Array<{ id: PlaceCategory; label: string }> = [
  { id: 'FOOD', label: 'Ăn uống' }, { id: 'SIGHTSEEING', label: 'Tham quan' },
  { id: 'ACCOMMODATION', label: 'Lưu trú' }, { id: 'ENTERTAINMENT', label: 'Giải trí' },
  { id: 'SHOPPING', label: 'Mua sắm' }, { id: 'TRANSPORT', label: 'Di chuyển' },
];
export interface PlaceSearchProps {
  destination?: string; latitude?: number; longitude?: number; category?: PlaceCategory;
  placeholder?: string; floating?: boolean; showCategories?: boolean; canSelect?: boolean;
  selectionLabel?: string; onSelect: (place: PlaceSearchResult) => void;
  onPreview?: (place: ResolvedPlaceResponse) => void;
  onDragPlace?: (event: DragEvent<HTMLElement>, place: PlaceSearchResult) => void;
  onClose?: () => void;
}

export function PlaceSearch({ destination = '', latitude, longitude, category, floating = false,
  showCategories = false, canSelect = true, selectionLabel = 'Đề xuất', placeholder = 'Tên địa điểm, quán ăn, trải nghiệm…',
  onSelect, onPreview, onDragPlace, onClose,
}: PlaceSearchProps) {
  void onPreview;
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(!floating);
  const [filter, setFilter] = useState<PlaceCategory | undefined>(category);
  const { search, area, canSearch, busy } = usePlaceSearch({ query: text, category: showCategories ? filter : category, destination, latitude, longitude, enabled: open });
  const choose = (place: PlaceSearchResult) => { if (!dragging.current && canSelect) { onSelect(place); } };
  useEffect(() => {
    if (!floating || !open) return;
    const outside = (event: PointerEvent) => { if (!container.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [floating, open]);

  return (
    <div
      ref={container}
      className="relative min-w-0 space-y-2.5"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          setOpen(false);
          input.current?.focus();
          onClose?.();
        }
      }}
    >
      <div className="relative flex items-center rounded-xl border border-slate-200 bg-slate-100/80 transition-colors focus-within:border-slate-300 focus-within:bg-white focus-within:ring-2 focus-within:ring-slate-200/70">
        <MapPin size={16} className="ml-3 shrink-0 text-slate-400" fill="currentColor" stroke="white" strokeWidth={1.5} aria-hidden="true" />
        <input
          ref={input}
          id={id}
          type="search"
          aria-label={destination ? `Tìm địa điểm tại ${destination}` : 'Tìm địa điểm'}
          aria-controls={`${id}-results`}
          autoComplete="off"
          maxLength={200}
          value={text}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setText(event.target.value);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setOpen(true);
              container.current?.querySelector<HTMLButtonElement>('[data-place-select]')?.focus();
            }
          }}
          className="min-h-11 w-full min-w-0 bg-transparent px-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
        />
        {busy && open && canSearch && (
          <Loader2 size={15} className="mr-3 shrink-0 animate-spin text-slate-500" aria-hidden="true" />
        )}
      </div>

      {showCategories && (
        <div className="flex flex-wrap gap-2" aria-label="Danh mục gợi ý">
          {categories.map((value) => (
            <button
              key={value.id}
              type="button"
              aria-pressed={filter === value.id}
              onClick={() => {
                setFilter(filter === value.id ? undefined : value.id);
                setText('');
                setOpen(true);
              }}
              className={`min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                filter === value.id
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {value.label}
            </button>
          ))}
        </div>
      )}

      {open && (
        <div
          id={`${id}-results`}
          className={
            floating
              ? 'absolute inset-x-0 top-full z-40 mt-1 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl'
              : 'overflow-hidden rounded-xl border border-slate-200 bg-white'
          }
        >
          {text.trim().length >= 2 && (
            <div className="flex items-center gap-3 bg-slate-100/90 px-4 py-2.5 border-b border-slate-200/70">
              <Search size={18} className="shrink-0 text-slate-800" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900 leading-snug">{text.trim()}</p>
                <p className="truncate text-xs text-slate-600 leading-snug">
                  {area.center
                    ? `Ưu tiên quanh ${destination || 'vị trí chuyến đi'} · bán kính 20 km`
                    : 'Kết quả tìm kiếm địa điểm'}
                </p>
              </div>
            </div>
          )}

          {area.isError && !area.center && (
            <p className="px-4 py-2 text-xs leading-5 text-slate-500 border-b border-slate-100">
              Chưa xác định được tâm tìm kiếm của chuyến đi. Bạn vẫn có thể tìm bằng tên địa điểm và tỉnh/thành.
            </p>
          )}

          {busy && canSearch ? (
            <p role="status" className="flex min-h-24 items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              Đang tìm địa điểm…
            </p>
          ) : search.isError && canSearch ? (
            <div className="p-3">
              <ErrorAlert
                variant="compact"
                message={placeErrorMessage(search.error)}
                onRetry={() => void search.refetch()}
                retrying={search.isFetching}
              />
            </div>
          ) : !canSearch ? (
            <div className="px-4 py-6 text-center text-xs leading-6 text-slate-500">
              <Compass size={22} className="mx-auto mb-1.5 text-slate-400" aria-hidden="true" />
              Nhập ít nhất 2 ký tự{showCategories || category ? ' hoặc chọn danh mục để xem gợi ý.' : ' để bắt đầu tìm kiếm.'}
            </div>
          ) : !search.data?.length ? (
            <p role="status" className="px-4 py-6 text-center text-xs leading-6 text-slate-500">
              Chưa tìm thấy kết quả phù hợp. Thử tên địa điểm khác hoặc thêm tỉnh/thành.
            </p>
          ) : (
            <ul className="py-1" aria-label="Kết quả địa điểm">
              {search.data.map((place) => (
                <li
                  key={place.externalPlaceId}
                  draggable={!!onDragPlace && canSelect}
                  onDragStart={(event) => {
                    dragging.current = true;
                    onDragPlace?.(event, place);
                  }}
                  onDragEnd={() => {
                    dragging.current = false;
                  }}
                >
                  <button
                    type="button"
                    data-place-select
                    disabled={!canSelect}
                    aria-label={`${selectionLabel} ${place.name}`}
                    onClick={() => choose(place)}
                    onKeyDown={(event) => {
                      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                        event.preventDefault();
                        const buttons = Array.from(
                          container.current?.querySelectorAll<HTMLButtonElement>('[data-place-select]') || []
                        );
                        const next = buttons.indexOf(event.currentTarget) + (event.key === 'ArrowDown' ? 1 : -1);
                        if (next < 0) input.current?.focus();
                        else buttons[next % buttons.length]?.focus();
                      }
                    }}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none disabled:cursor-default cursor-pointer"
                  >
                    <MapPin
                      size={18}
                      className="shrink-0 text-slate-900"
                      fill="currentColor"
                      stroke="white"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900 leading-snug">
                        {place.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 leading-snug mt-0.5">
                        {place.address}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-2 text-[11px] text-slate-500">
            <a className="hover:underline" href="https://goong.io/" target="_blank" rel="noreferrer">
              Dữ liệu địa điểm: Goong Maps
            </a>
            {floating && (
              <button
                type="button"
                className="inline-flex min-h-7 items-center gap-1 rounded px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                onClick={() => {
                  setOpen(false);
                  input.current?.focus();
                  onClose?.();
                }}
              >
                <X size={12} aria-hidden="true" />
                Đóng
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
