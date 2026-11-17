import { MapPin } from 'lucide-react';
import { usePlace } from '../hooks/usePlace';
export function PlaceLabel({ placeId }: { placeId: string }) {
  const query = usePlace(placeId);
  return <div className="mt-2 flex items-start gap-1.5 text-xs text-text-secondary"><MapPin size={14} className="mt-0.5 shrink-0 text-brand-primary" /><span>{query.data?.place.name || (query.isError ? 'Chưa tải được địa điểm' : 'Đang tải địa điểm…')}{query.data && <span className="mt-1 block text-[11px]">{query.data.place.address}</span>}</span></div>;
}
