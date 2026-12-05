import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Loader2, MapPin, Star } from 'lucide-react';
import { resolvedPlaceOptions } from '../hooks/usePlaceSearch';
import { hasCoordinates, placeMapUrl } from '../utils/placePresentation';
import type { PlaceSearchResult, ResolvedPlaceResponse } from '../types/place.types';
import { PlaceRequestError } from './PlaceRequestError';

export function PlaceDetails({ result, onPreview, onSelect, canSelect }: {
  result: PlaceSearchResult; onPreview?: (place: ResolvedPlaceResponse) => void;
  onSelect: (result: PlaceSearchResult) => void; canSelect: boolean;
}) {
  const query = useQuery(resolvedPlaceOptions(result.externalPlaceId));
  if (query.isPending) return <p role="status" className="flex items-center gap-2 p-3 text-xs text-slate-500"><Loader2 size={14} className="animate-spin" />Đang lấy thông tin địa điểm…</p>;
  if (query.isError) return <PlaceRequestError error={query.error} retry={() => void query.refetch()} />;
  const place = query.data;
  return <div className="space-y-3 rounded-xl bg-slate-50 p-3 text-xs">
    <p className="flex items-start gap-2 leading-6 text-slate-600"><MapPin size={14} className="mt-1 shrink-0" />{place.address || 'Chưa có địa chỉ chi tiết'}</p>
    {place.rating != null && <p className="flex items-center gap-1 text-amber-700"><Star size={13} />{place.rating} · Đánh giá từ nhà cung cấp</p>}
    <div className="flex flex-wrap gap-2">
      {onPreview && hasCoordinates(place) && <button type="button" onClick={() => onPreview(place)} className="min-h-10 rounded-lg border border-slate-200 bg-white px-3 font-semibold">Xem trên bản đồ</button>}
      {hasCoordinates(place) && <a target="_blank" rel="noreferrer" href={placeMapUrl(place)} className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3">Google Maps<ExternalLink size={12} /></a>}
      {canSelect && <button type="button" onClick={() => onSelect({ ...result, name: place.name, address: place.address || result.address })} className="min-h-10 rounded-lg bg-slate-900 px-3 font-semibold text-white">Đề xuất địa điểm này</button>}
    </div>
    <p className="text-[11px] text-slate-500">Chỉ xem thông tin. Địa điểm được thêm vào lịch trình sau khi nhóm chốt bình chọn.</p>
  </div>;
}
