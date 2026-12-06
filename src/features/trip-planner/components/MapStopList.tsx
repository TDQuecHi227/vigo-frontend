import { MapPin } from 'lucide-react';
import { hasCoordinates, placeMapUrl } from '@/features/place/utils/placePresentation';
import type { ItineraryDay } from '../types/planner.types';
import type { MapStop } from './InteractiveMapPreview';

export function MapStopList({ stops, selectedItemId, onSelect, currentDay, allDays, scope, onReload }: {
  stops: MapStop[]; selectedItemId?: string | null; onSelect?: (itemId: string, dayId: string) => void;
  currentDay?: ItineraryDay; allDays?: ItineraryDay[]; scope: 'day' | 'all'; onReload?: () => void;
}) {
  const days = scope === 'all' ? allDays || [] : currentDay ? [currentDay] : [];
  const missing = days.flatMap((day) => day.items).filter((item) => item.placeId && !stops.some((stop) => stop.item.id === item.id));
  return <section aria-label="Danh sách điểm dừng" className="shrink-0 space-y-2 pb-2">
    {stops.length > 0 && <><h3 className="text-xs font-bold text-slate-600">Điểm dừng theo lịch trình</h3><ol className="space-y-2">{stops.map((stop) => <li key={stop.item.id} className={`rounded-xl border bg-white p-3 ${selectedItemId === stop.item.id ? 'border-orange-400 ring-1 ring-orange-200' : 'border-slate-200'}`}>
      <button type="button" onClick={() => onSelect?.(stop.item.id, stop.dayId)} aria-pressed={selectedItemId === stop.item.id} className="flex min-h-10 w-full items-start gap-2 text-left"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-slate-100 text-[11px] font-bold">{stop.orderNumber}</span><span className="min-w-0"><span className="block break-words text-xs font-bold text-slate-800">{stop.place.name || stop.item.title}</span><span className="mt-1 block text-[11px] leading-5 text-slate-500">{scope === 'all' ? `${stop.dayLabel} · ` : ''}{stop.place.address}</span></span></button>
      {hasCoordinates(stop.place) && <a className="mt-1 inline-flex min-h-8 items-center gap-1 text-[11px] font-semibold text-orange-800" href={placeMapUrl(stop.place)} target="_blank" rel="noreferrer"><MapPin size={12} />Mở địa điểm trên Google Maps</a>}
    </li>)}</ol></>}
    {missing.length > 0 && <div role="status" className="rounded-xl border border-slate-200 bg-white p-3 text-xs leading-6 text-slate-500"><p>{missing.length} hoạt động đã chọn địa điểm nhưng chưa tải được tọa độ hợp lệ.</p>{onReload && <button type="button" onClick={onReload} className="min-h-9 font-semibold text-orange-800 underline">Tải lại địa điểm</button>}</div>}
  </section>;
}
