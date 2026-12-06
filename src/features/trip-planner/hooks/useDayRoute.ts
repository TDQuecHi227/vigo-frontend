import { useQuery } from '@tanstack/react-query';
import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import { itineraryApi } from '../api/itineraryApi';
import type { ItineraryDay } from '../types/planner.types';
import { routeStopKey } from '../utils/routeStops';

export function useDayRoute(tripId: string | undefined, day: ItineraryDay | undefined, vehicle: 'car' | 'bike', places: Record<string, ResolvedPlaceResponse>, enabled = true) {
  return useQuery(dayRouteOptions(tripId, day, vehicle, places, enabled));
}
export function dayRouteOptions(tripId: string | undefined, day: ItineraryDay | undefined, vehicle: 'car' | 'bike', places: Record<string, ResolvedPlaceResponse>, enabled = true) {
  const stops = routeStopKey(day, places);
  return {
    queryKey: ['itinerary-route', tripId, day?.dayNumber, vehicle, stops],
    queryFn: ({ signal }: { signal: AbortSignal }) => itineraryApi.getDayRoute(tripId!, day!.dayNumber, vehicle, signal),
    enabled: enabled && !!tripId && !!day?.dayNumber && stops.length >= 2,
    retry: false as const, staleTime: 60_000,
  };
}
