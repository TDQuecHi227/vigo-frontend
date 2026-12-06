import { ExternalLink, Loader2, Navigation } from 'lucide-react';
import { PlaceRequestError } from '@/features/place/components/PlaceRequestError';
import { formatDistance, formatDuration } from '@/features/place/utils/placePresentation';
import type { RouteResponse } from '../types/planner.types';
import type { MapStop } from './InteractiveMapPreview';

export function MapRouteSummary({ scope, stops, route, loading, error, vehicle, onRetry }: {
  scope: 'day' | 'all'; stops: MapStop[]; route?: RouteResponse | null; loading: boolean;
  error?: unknown; vehicle: 'car' | 'bike'; onRetry?: () => void;
}) {
  const shown = stops.slice(0, 5);
  const first = shown[0]?.place;
  const last = shown[shown.length - 1]?.place;
  const url = first && last ? `https://www.google.com/maps/dir/?${new URLSearchParams({ api: '1', origin: `${first.latitude},${first.longitude}`, destination: `${last.latitude},${last.longitude}`, waypoints: shown.slice(1, -1).map((stop) => `${stop.place.latitude},${stop.place.longitude}`).join('|'), travelmode: 'driving' })}` : undefined;
  return <section aria-label="Thông tin tuyến đường" className="shrink-0 space-y-3 rounded-xl border border-slate-200 bg-white p-3 text-xs">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-bold text-slate-800"><Navigation size={15} />{scope === 'all' ? 'Tổng quan các ngày' : `Tuyến đường · ${vehicle === 'bike' ? 'Xe máy' : 'Ô tô'}`}</h3>{scope === 'day' && stops.length >= 2 && url && <a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-orange-800">Google Maps{stops.length > 5 ? ' (5 điểm đầu)' : ''}<ExternalLink size={12} /></a>}</div>
    {scope === 'all' ? <p className="leading-6 text-slate-500">{stops.length} điểm dừng. Nét đứt nối thứ tự các điểm theo ngày, không phải tuyến đường di chuyển. Chọn “Ngày này” để xem tuyến Goong.</p>
      : !stops.length ? <p className="leading-6 text-slate-500">Chưa có địa điểm đã chốt có tọa độ cho ngày này. Tìm và đề xuất địa điểm để cùng nhóm chọn.</p>
      : stops.length === 1 ? <p className="leading-6 text-slate-500">Có 1 điểm dừng. Cần ít nhất 2 điểm có tọa độ để tính tuyến đường.</p>
      : loading ? <p role="status" className="flex items-center gap-2 leading-6 text-slate-500"><Loader2 size={14} className="animate-spin" />Đang tính tuyến đường Goong…</p>
      : error ? <PlaceRequestError error={error} retry={onRetry} />
      : route?.legs.length ? <><p className="font-semibold text-slate-700">{route.legs.length} chặng · {formatDistance(route.totalDistanceMeters)} · khoảng {formatDuration(route.totalDurationSeconds)}</p><ol className="max-h-40 space-y-2 overflow-y-auto">{route.legs.map((leg) => {
        const from = stops.find((stop) => stop.item.id === leg.fromItemId);
        const to = stops.find((stop) => stop.item.id === leg.toItemId);
        return <li key={`${leg.fromItemId}-${leg.toItemId}`} className="flex flex-wrap items-baseline justify-between gap-2 border-t border-slate-100 pt-2"><span className="min-w-0 flex-1 break-words leading-5 text-slate-600">{from?.place.name || 'Điểm đi'} → {to?.place.name || 'Điểm đến'}</span><span className="shrink-0 text-[11px] text-slate-500">{formatDistance(leg.distanceMeters)} · {formatDuration(leg.durationSeconds)}</span></li>;
      })}</ol><p className="text-[10px] leading-5 text-slate-500">Ước tính từ Goong Maps. Google Maps sẽ tính lại tuyến khi mở liên kết.</p></>
      : <p className="leading-6 text-slate-500">Chưa có tuyến đường phù hợp.{onRetry && <button type="button" onClick={onRetry} className="ml-2 min-h-9 font-semibold text-orange-800 underline">Tính lại</button>}</p>}
    {scope === 'day' && stops.length >= 2 && !route?.polyline?.length && !loading && <p className="text-[11px] leading-5 text-slate-500">Nét đứt trên bản đồ chỉ nối thứ tự các điểm, không dùng để ước tính quãng đường hoặc thời gian.</p>}
  </section>;
}
