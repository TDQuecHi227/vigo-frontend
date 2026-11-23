import { axiosClient } from '@/lib/axiosClient';
import type {
  ItineraryResponse,
  ItineraryItemResponse,
  CreateItineraryItemRequest,
  UpdateItineraryItemRequest,
  PlaceSearchResult,
} from '../types/planner.types';

export const itineraryApi = {
  // GET /trips/{tripId}/itinerary
  async getItinerary(tripId: string): Promise<ItineraryResponse> {
    const response = await axiosClient.get<ItineraryResponse>(`/trips/${tripId}/itinerary`);
    return response.data;
  },

  // POST /trips/{tripId}/itinerary/days/{dayId}/items
  async createItem(
    tripId: string,
    dayId: string,
    data: CreateItineraryItemRequest
  ): Promise<ItineraryItemResponse> {
    const response = await axiosClient.post<ItineraryItemResponse>(
      `/trips/${tripId}/itinerary/days/${dayId}/items`,
      data
    );
    return response.data;
  },

  // PATCH /trips/{tripId}/itinerary/items/{itemId}
  async updateItem(
    tripId: string,
    itemId: string,
    data: UpdateItineraryItemRequest
  ): Promise<ItineraryItemResponse> {
    const response = await axiosClient.patch<ItineraryItemResponse>(
      `/trips/${tripId}/itinerary/items/${itemId}`,
      data
    );
    return response.data;
  },

  // GET /places/search
  async searchPlaces(q: string, limit = 10): Promise<PlaceSearchResult[]> {
    const response = await axiosClient.get<{ results: PlaceSearchResult[] }>(
      '/places/search',
      { params: { q, limit } }
    );
    return response.data?.results || [];
  },
};
