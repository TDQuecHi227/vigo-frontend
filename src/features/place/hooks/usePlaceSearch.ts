import { useQuery } from '@tanstack/react-query';
import { useDebounce } from '@/hooks/useDebounce';
import { placeApi } from '../api/placeApi';
import type { PlaceCategory, ResolvedPlaceResponse } from '../types/place.types';
import { hasCoordinates } from '../utils/placePresentation';

export const placeKeys = {
  detail: (id: string) => ['place', id] as const,
  resolve: (id: string) => ['place-resolve', id] as const,
  destinations: (q: string) => ['destinations', q] as const,
};
export const resolvedPlaceOptions = (externalId: string) => ({
  queryKey: placeKeys.resolve(externalId), queryFn: () => placeApi.resolvePlace(externalId), staleTime: 5 * 60_000, retry: false as const,
});

export function useDestinationCenter(destination = '', latitude?: number, longitude?: number) {
  const supplied = { latitude, longitude };
  const query = useQuery({
    queryKey: placeKeys.destinations(destination.trim()),
    queryFn: ({ signal }) => placeApi.getDestinations(destination.trim(), signal),
    enabled: !hasCoordinates(supplied) && !!destination.trim(),
    staleTime: 5 * 60_000, retry: false,
  });
  const first = query.data?.find(hasCoordinates);
  return { ...query, center: hasCoordinates(supplied) ? supplied : first };
}

export function usePlaceSearch({ query, category, destination = '', latitude, longitude, enabled = true }: {
  query: string; category?: PlaceCategory; destination?: string; latitude?: number; longitude?: number; enabled?: boolean;
}) {
  const debounced = useDebounce(query.trim(), 350);
  const area = useDestinationCenter(destination, latitude, longitude);
  const waitingForArea = !hasCoordinates({ latitude, longitude }) && !!destination.trim() && area.isPending;
  const canSearch = debounced.length >= 2 || !!category;
  const search = useQuery({
    queryKey: ['place-search', debounced, category, area.center?.latitude, area.center?.longitude],
    queryFn: ({ signal }) => placeApi.searchPlaces({
      q: debounced || undefined, category,
      ...(area.center ? { latitude: area.center.latitude, longitude: area.center.longitude, radiusMeters: 20_000 } : {}), limit: 15,
    }, signal),
    enabled: enabled && canSearch && !waitingForArea && query.trim() === debounced,
    staleTime: 60_000, retry: false,
  });
  return { search, area, canSearch, busy: waitingForArea || query.trim() !== debounced || (canSearch && search.isPending) };
}

export function searchResultFromPlace(place: ResolvedPlaceResponse) {
  return { provider: place.provider, externalPlaceId: place.externalPlaceId, name: place.name, address: place.address || '',
    latitude: place.latitude, longitude: place.longitude, categories: place.categories };
}
