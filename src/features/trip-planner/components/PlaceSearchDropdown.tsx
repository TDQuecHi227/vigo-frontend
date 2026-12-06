import { PlaceSearch } from '@/features/place/components/PlaceSearch';
import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import { resolveActivityCategoryId } from '../constants/activityCategories';
import { formatCategoryLabel } from '../utils/placeHelpers';

export interface SelectedPlaceData {
  title: string; address?: string; imageUrl?: string; costVND?: number; category?: string;
  latitude?: number; longitude?: number; externalPlaceId?: string;
}
interface PlaceSearchDropdownProps {
  itemId?: string; dayLabel?: string; startTime?: string; endTime?: string; slotTitle?: string;
  destinationQuery?: string; category?: string; latitude?: number; longitude?: number;
  onSelectPlace: (place: SelectedPlaceData) => void;
  onPreviewPlace?: (place: ResolvedPlaceResponse) => void;
  onDeleteSlot?: () => void; onClose?: () => void; placeholder?: string;
}
export function PlaceSearchDropdown({ itemId, dayLabel, startTime, endTime, slotTitle,
  destinationQuery, category, latitude, longitude, onSelectPlace, onPreviewPlace, onDeleteSlot, onClose, placeholder,
}: PlaceSearchDropdownProps) {
  return <div className="flex items-start gap-2"><div className="min-w-0 flex-1"><PlaceSearch
    floating destination={destinationQuery} category={resolveActivityCategoryId(category)} latitude={latitude} longitude={longitude}
    placeholder={placeholder} onClose={onClose} onPreview={onPreviewPlace}
    onSelect={(place) => onSelectPlace({ externalPlaceId: place.externalPlaceId, title: place.name, address: place.address,
      category: formatCategoryLabel(place.categories), latitude: place.latitude ?? undefined, longitude: place.longitude ?? undefined })}
    onDragPlace={(event, place) => {
      const payload = { itemId, dayLabel, startTime, endTime, slotTitle, externalPlaceId: place.externalPlaceId,
        title: place.name, name: place.name, address: place.address, category: formatCategoryLabel(place.categories) };
      event.dataTransfer.setData('application/json', JSON.stringify(payload));
      event.dataTransfer.setData('text/plain', place.name);
      event.dataTransfer.effectAllowed = 'copy';
    }}
  /></div>{onDeleteSlot && <button type="button" onClick={onDeleteSlot} className="min-h-11 px-2 text-xs text-slate-500 hover:text-rose-700">Xóa</button>}</div>;
}
