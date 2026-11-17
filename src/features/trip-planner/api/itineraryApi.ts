import { axiosClient } from '@/lib/axiosClient';
import type { ItineraryItemResponse } from '@/features/trip/types/trip.types';
import type { Itinerary, ActivityInput, UpdateActivity } from '../types/planner.types';
export const itineraryApi = {
  async get(tripId: string, signal?: AbortSignal) { return (await axiosClient.get<Itinerary>(`/trips/${tripId}/itinerary`, { signal })).data; },
  async create(tripId: string, dayId: string, body: ActivityInput) { return (await axiosClient.post<ItineraryItemResponse>(`/trips/${tripId}/itinerary/days/${dayId}/items`, body)).data; },
  async update(tripId: string, itemId: string, body: UpdateActivity) { return (await axiosClient.patch<ItineraryItemResponse>(`/trips/${tripId}/itinerary/items/${itemId}`, body)).data; },
};
