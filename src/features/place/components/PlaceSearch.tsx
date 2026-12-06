import { useEffect, useId, useRef, useState, type DragEvent } from 'react';
import { Compass, Info, Loader2, MapPin, Plus, Search, X } from 'lucide-react';
import type { PlaceCategory, PlaceSearchResult, ResolvedPlaceResponse } from '../types/place.types';
import { usePlaceSearch } from '../hooks/usePlaceSearch';
import { PlaceRequestError } from './PlaceRequestError';
import { PlaceDetails } from './PlaceDetails';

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
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(!floating);
  const [filter, setFilter] = useState<PlaceCategory | undefined>(category);
  const [detailId, setDetailId] = useState<string | null>(null);
  const { search, area, canSearch, busy } = usePlaceSearch({ query: text, category: showCategories ? filter : category, destination, latitude, longitude, enabled: open });
  const choose = (place: PlaceSearchResult) => { if (!dragging.current && canSelect) { onSelect(place); if (floating) setOpen(false); } };
  useEffect(() => {
    if (!floating || !open) return;
    const outside = (event: PointerEvent) => { if (!container.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [floating, open]);
  return <div ref={container} className="relative min-w-0 space-y-3" onKeyDown={(event) => {
    if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); input.current?.focus(); onClose?.(); }
  }}>
    <div className="relative flex items-center rounded-xl border border-slate-200 bg-slate-50 focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/20">
      <Search size={16} className="ml-3 shrink-0 text-slate-400" />
      <input ref={input} id={id} type="search" aria-label={destination ? `Tìm địa điểm tại ${destination}` : 'Tìm địa điểm'} aria-controls={`${id}-results`} autoComplete="off" maxLength={200}
        value={text} placeholder={placeholder} onFocus={() => setOpen(true)} onChange={(event) => { setText(event.target.value); setOpen(true); setDetailId(null); }}
        onKeyDown={(event) => { if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); container.current?.querySelector<HTMLButtonElement>('[data-place-select]')?.focus(); } }}
        className="min-h-11 w-full min-w-0 bg-transparent px-3 text-sm outline-none" />
      {busy && open && canSearch && <Loader2 size={15} className="mr-3 shrink-0 animate-spin text-orange-600" />}
    </div>
    {showCategories && <div className="flex flex-wrap gap-2" aria-label="Danh mục gợi ý">{categories.map((value) => <button key={value.id} type="button" aria-pressed={filter === value.id}
      onClick={() => { setFilter(filter === value.id ? undefined : value.id); setText(''); setOpen(true); setDetailId(null); }}
      className={`min-h-9 rounded-full border px-3 text-xs font-semibold ${filter === value.id ? 'border-orange-300 bg-orange-50 text-orange-800' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>{value.label}</button>)}</div>}
    {open && <div id={`${id}-results`} className={floating ? 'absolute inset-x-0 top-full z-40 mt-2 max-h-96 space-y-2 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-xl' : 'space-y-3'}>
      <p className="flex items-start gap-1.5 text-[11px] leading-5 text-slate-500"><MapPin size={13} className="mt-1 shrink-0" />{area.center ? `Ưu tiên quanh ${destination || 'vị trí chuyến đi'} · bán kính tìm kiếm 20 km` : area.isPending && destination ? 'Đang xác định khu vực chuyến đi…' : 'Tìm theo từ khóa trên toàn quốc. Nhập rõ tỉnh/thành nếu cần.'}</p>
      {area.isError && !area.center && <p className="text-xs leading-5 text-slate-500">Chưa xác định được tâm tìm kiếm của chuyến đi. Bạn vẫn có thể tìm bằng tên địa điểm và tỉnh/thành.</p>}
      {busy && canSearch ? <p role="status" className="flex min-h-24 items-center justify-center gap-2 text-xs text-slate-500"><Loader2 size={17} className="animate-spin" />Đang tìm địa điểm…</p>
        : search.isError && canSearch ? <PlaceRequestError error={search.error} retry={() => void search.refetch()} />
        : !canSearch ? <div className="py-5 text-center text-xs leading-6 text-slate-500"><Compass size={24} className="mx-auto mb-2 text-slate-400" />Nhập ít nhất 2 ký tự{showCategories || category ? ' hoặc chọn danh mục để xem gợi ý.' : ' để bắt đầu tìm kiếm.'}</div>
        : !search.data?.length ? <p role="status" className="py-5 text-center text-xs leading-6 text-slate-500">Chưa tìm thấy kết quả phù hợp. Thử tên địa điểm khác hoặc thêm tỉnh/thành.</p>
        : <ul className="space-y-2" aria-label="Kết quả địa điểm">{search.data.map((place) => <li key={place.externalPlaceId} className="space-y-2 rounded-xl border border-slate-200 bg-white p-3"
          draggable={!!onDragPlace && canSelect} onDragStart={(event) => { dragging.current = true; onDragPlace?.(event, place); }} onDragEnd={() => { dragging.current = false; }}>
          <div className="flex items-start gap-3"><span className="mt-1 grid size-8 shrink-0 place-items-center rounded-lg bg-orange-50 text-orange-700"><MapPin size={16} /></span>
            <div className="min-w-0 flex-1"><p className="break-words text-sm font-bold text-slate-900">{place.name}</p><p className="mt-1 break-words text-xs leading-5 text-slate-500">{place.address}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" aria-expanded={detailId === place.externalPlaceId} aria-label={`Chi tiết ${place.name}`} onClick={() => setDetailId(detailId === place.externalPlaceId ? null : place.externalPlaceId)} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600"><Info size={13} />Chi tiết</button>
                {canSelect && <button type="button" data-place-select onClick={() => choose(place)} aria-label={`${selectionLabel} ${place.name}`} onKeyDown={(event) => {
                  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); const buttons = Array.from(container.current?.querySelectorAll<HTMLButtonElement>('[data-place-select]') || []); const next = buttons.indexOf(event.currentTarget) + (event.key === 'ArrowDown' ? 1 : -1); if (next < 0) input.current?.focus(); else buttons[next % buttons.length]?.focus(); }
                }} className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-xs font-semibold text-white hover:bg-black"><Plus size={13} />{selectionLabel}</button>}
              </div>
            </div>
          </div>
          {detailId === place.externalPlaceId && <PlaceDetails key={place.externalPlaceId} result={place} onSelect={choose} onPreview={onPreview} canSelect={canSelect} />}
        </li>)}</ul>}
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[10px] text-slate-500"><a className="underline" href="https://goong.io/" target="_blank" rel="noreferrer">Dữ liệu địa điểm: Goong Maps</a>
        {floating && <button type="button" className="inline-flex min-h-8 items-center gap-1 px-2 text-xs" onClick={() => { setOpen(false); input.current?.focus(); onClose?.(); }}><X size={12} />Đóng</button>}
      </div>
    </div>}
  </div>;
}
