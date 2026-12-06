import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import { hasCoordinates } from '@/features/place/utils/placePresentation';
import type { ItineraryDay, RouteResponse } from '../types/planner.types';

/** Include order, coordinates and versions so a saved change cannot reuse an old route. */
export function routeStopKey(day: ItineraryDay | undefined, places: Record<string, ResolvedPlaceResponse>) {
  return (day?.items || []).slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .flatMap((item) => {
      const place = item.placeId ? places[item.placeId] : undefined;
      return place && hasCoordinates(place) ? [[item.id, item.placeId, item.version, place.latitude, place.longitude, place.updatedAt]] : [];
    });
}
export function routeMatches(route: RouteResponse | null | undefined, day: ItineraryDay | undefined, vehicle: string, places: Record<string, ResolvedPlaceResponse>) {
  if (!route || !day || route.dayNumber !== day.dayNumber || route.vehicle !== vehicle) return false;
  const stops = routeStopKey(day, places);
  return route.legs.length === stops.length - 1 && route.legs.every((leg, index) => leg.fromItemId === stops[index][0] && leg.fromPlaceId === stops[index][1]
    && leg.toItemId === stops[index + 1][0] && leg.toPlaceId === stops[index + 1][1]);
}
