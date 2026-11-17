import { useQuery } from '@tanstack/react-query';
import { itineraryApi } from '../api/itineraryApi';
export const itineraryKey = (tripId: string) => ['itinerary', tripId] as const;
export function useItinerary(tripId: string) {
  return useQuery({ queryKey: itineraryKey(tripId), queryFn: ({ signal }) => itineraryApi.get(tripId, signal), enabled: !!tripId });
}
